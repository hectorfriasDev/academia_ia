import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { AiService } from '../ai/ai.service';
import {
  Note,
  QuestionType,
  Quiz,
  QuizQuestion,
  QuizStatus,
} from '../entities';
import { CreateQuizDto } from './dto/create-quiz.dto';
import { QuizAnswerResult, QuizResult } from './dto/quiz-result.dto';
import { SubmitQuizDto } from './dto/submit-quiz.dto';
import { UpdateQuestionDto, UpdateQuizDto } from './dto/update-quiz.dto';

@Injectable()
export class QuizzesService {
  constructor(
    @InjectRepository(Quiz)
    private readonly quizzesRepository: Repository<Quiz>,
    @InjectRepository(QuizQuestion)
    private readonly questionsRepository: Repository<QuizQuestion>,
    @InjectRepository(Note)
    private readonly notesRepository: Repository<Note>,
    private readonly aiService: AiService,
    private readonly dataSource: DataSource,
  ) {}

  async create(dto: CreateQuizDto): Promise<Quiz> {
    const note = await this.notesRepository.findOne({
      where: { id: dto.noteId },
    });
    if (!note) {
      throw new NotFoundException(`Apunte ${dto.noteId} no encontrado`);
    }

    const { questions } = await this.aiService.generateQuiz(
      note.rawText,
      dto.difficulty,
      dto.questionCount,
    );

    const quiz = await this.quizzesRepository.save(
      this.quizzesRepository.create({
        noteId: dto.noteId,
        title: dto.title,
        difficulty: dto.difficulty,
        status: QuizStatus.DRAFT,
        approvedAt: null,
      }),
    );

    const entities = questions.map((question, index) =>
      this.questionsRepository.create({
        quizId: quiz.id,
        questionType: question.questionType,
        prompt: question.prompt,
        optionsJson: question.options,
        correctAnswer: question.correctAnswer,
        justification: question.justification,
        orderIndex: index + 1,
      }),
    );

    await this.questionsRepository.save(entities);

    return this.findOne(quiz.id);
  }

  findAll(noteId?: number): Promise<Quiz[]> {
    return this.quizzesRepository.find({
      where: noteId ? { noteId } : {},
      order: { createdAt: 'DESC', id: 'DESC' },
    });
  }

  async findOne(id: number): Promise<Quiz> {
    const quiz = await this.quizzesRepository.findOne({
      where: { id },
      relations: { questions: true },
    });
    if (!quiz) {
      throw new NotFoundException(`Evaluación ${id} no encontrada`);
    }

    quiz.questions = [...(quiz.questions ?? [])].sort(
      (a, b) => a.orderIndex - b.orderIndex,
    );

    return quiz;
  }

  async update(id: number, dto: UpdateQuizDto): Promise<Quiz> {
    const quiz = await this.findOne(id);

    if (quiz.status === QuizStatus.APPROVED) {
      throw new BadRequestException(
        'No se puede editar una evaluación aprobada',
      );
    }

    const existing = quiz.questions ?? [];
    const changes = dto.questions ?? [];

    const unknownIds = changes
      .map((change) => change.id)
      .filter(
        (questionId) =>
          !existing.some((question) => question.id === questionId),
      );
    if (unknownIds.length > 0) {
      throw new BadRequestException(
        `Las preguntas ${unknownIds.join(', ')} no pertenecen a la evaluación ${id}`,
      );
    }

    const merged = existing.map((question) => {
      const change = changes.find((item) => item.id === question.id);
      return change ? this.mergeQuestion(question, change) : question;
    });

    const sorted = [...merged].sort(
      (a, b) => a.orderIndex - b.orderIndex || a.id - b.id,
    );
    const renumbered = sorted.map((question, index) => ({
      ...question,
      orderIndex: index + 1,
    }));

    await this.dataSource.transaction(async (manager: EntityManager) => {
      const quizChanges: Partial<Quiz> = {};
      if (dto.title !== undefined) {
        quizChanges.title = dto.title;
      }
      if (dto.difficulty !== undefined) {
        quizChanges.difficulty = dto.difficulty;
      }
      if (Object.keys(quizChanges).length > 0) {
        await manager.update(Quiz, id, quizChanges);
      }

      if (changes.length > 0) {
        await manager.save(QuizQuestion, renumbered);
      }
    });

    return this.findOne(id);
  }

  async approve(id: number): Promise<Quiz> {
    const quiz = await this.findOne(id);

    if (quiz.status === QuizStatus.APPROVED) {
      return quiz;
    }

    await this.quizzesRepository.update(id, {
      status: QuizStatus.APPROVED,
      approvedAt: new Date(),
    });

    return this.findOne(id);
  }

  private mergeQuestion(
    question: QuizQuestion,
    change: UpdateQuestionDto,
  ): QuizQuestion {
    if (
      change.questionType !== undefined &&
      change.questionType !== question.questionType
    ) {
      throw new BadRequestException(
        `No se puede cambiar el tipo de la pregunta ${question.id} (${question.questionType})`,
      );
    }

    const prompt = (change.prompt ?? question.prompt).trim();
    const justification =
      change.justification !== undefined
        ? change.justification.trim()
        : question.justification;
    const orderIndex = change.orderIndex ?? question.orderIndex;

    if (question.questionType === QuestionType.TF) {
      const answer = this.normalizeTrueFalse(
        change.correctAnswer ?? question.correctAnswer,
      );
      if (!answer) {
        throw new BadRequestException(
          `La respuesta de la pregunta ${question.id} debe ser Verdadero o Falso`,
        );
      }

      return {
        ...question,
        prompt,
        justification,
        orderIndex,
        optionsJson: ['Verdadero', 'Falso'],
        correctAnswer: answer,
      };
    }

    const options = (change.options ?? question.optionsJson ?? [])
      .map((option) => option.trim())
      .filter((option) => option !== '');

    if (options.length < 2) {
      throw new BadRequestException(
        `La pregunta ${question.id} debe tener al menos 2 opciones`,
      );
    }

    const submittedAnswer = (
      change.correctAnswer ?? question.correctAnswer
    ).trim();
    const matchedOption = options.find(
      (option) => this.normalize(option) === this.normalize(submittedAnswer),
    );
    if (!matchedOption) {
      throw new BadRequestException(
        `La respuesta correcta de la pregunta ${question.id} debe coincidir con una de sus opciones`,
      );
    }

    return {
      ...question,
      prompt,
      justification,
      orderIndex,
      optionsJson: options,
      correctAnswer: matchedOption,
    };
  }

  private normalizeTrueFalse(answer: string): 'Verdadero' | 'Falso' | null {
    const normalized = this.normalize(answer);

    if (['verdadero', 'true', 'v'].includes(normalized)) {
      return 'Verdadero';
    }

    if (['falso', 'false', 'f'].includes(normalized)) {
      return 'Falso';
    }

    return null;
  }

  async submitAnswers(id: number, dto: SubmitQuizDto): Promise<QuizResult> {
    const quiz = await this.findOne(id);
    const questions = quiz.questions ?? [];

    const submittedById = new Map<number, string>();
    for (const answer of dto.answers) {
      if (!submittedById.has(answer.questionId)) {
        submittedById.set(answer.questionId, answer.answer);
      }
    }

    const unknownIds = [...submittedById.keys()].filter(
      (questionId) => !questions.some((question) => question.id === questionId),
    );
    if (unknownIds.length > 0) {
      throw new BadRequestException(
        `Las preguntas ${unknownIds.join(', ')} no pertenecen a la evaluación ${id}`,
      );
    }

    const details: QuizAnswerResult[] = questions.map((question) => {
      const submittedAnswer = submittedById.get(question.id) ?? '';
      return {
        questionId: question.id,
        questionType: question.questionType,
        prompt: question.prompt,
        submittedAnswer,
        correctAnswer: question.correctAnswer,
        justification: question.justification,
        isCorrect: this.isCorrect(submittedAnswer, question.correctAnswer),
      };
    });

    const score = details.filter((detail) => detail.isCorrect).length;
    const total = details.length;

    return {
      quizId: quiz.id,
      score,
      total,
      percentage: total === 0 ? 0 : Math.round((score / total) * 100),
      details,
    };
  }

  private isCorrect(submitted: string, correct: string): boolean {
    return this.normalize(submitted) === this.normalize(correct);
  }

  private normalize(value: string): string {
    return value.trim().toLowerCase();
  }
}
