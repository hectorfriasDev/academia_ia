import { Component, Input, OnChanges, inject } from '@angular/core';
import {
  FormBuilder,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import {
  CreateQuizPayload,
  Quiz,
  QuizDifficulty,
  QuizQuestion,
  QuizResult,
  UpdateQuizPayload,
} from '../../models/quiz.model';
import { ApiService } from '../../services/api.service';

interface EditableQuestion {
  id: number;
  questionType: 'MCQ' | 'TF';
  prompt: string;
  options: string[];
  correctAnswer: string;
  justification: string;
}

@Component({
  selector: 'app-quiz-panel',
  standalone: true,
  imports: [ReactiveFormsModule, FormsModule],
  templateUrl: './quiz-panel.component.html',
})
export class QuizPanelComponent implements OnChanges {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(ApiService);

  @Input({ required: true }) noteId!: number;

  readonly difficulties: QuizDifficulty[] = [
    'BASIC',
    'INTERMEDIATE',
    'ADVANCED',
  ];

  readonly form = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.maxLength(200)]],
    difficulty: ['INTERMEDIATE' as QuizDifficulty, Validators.required],
    questionCount: [
      5,
      [Validators.required, Validators.min(1), Validators.max(20)],
    ],
  });

  quizzes: Quiz[] = [];
  quiz: Quiz | null = null;
  result: QuizResult | null = null;
  answers: Record<number, string> = {};

  editing = false;
  confirmingApprove = false;
  editTitle = '';
  editDifficulty: QuizDifficulty = 'INTERMEDIATE';
  editQuestions: EditableQuestion[] = [];

  loadingList = false;
  generating = false;
  loadingQuiz = false;
  submitting = false;
  savingEdit = false;
  approving = false;
  errorMessage: string | null = null;

  ngOnChanges(): void {
    this.resetState();
    this.loadQuizzes();
  }

  get questions(): QuizQuestion[] {
    return this.quiz?.questions ?? [];
  }

  get answeredCount(): number {
    return this.questions.filter(
      (question) => (this.answers[question.id] ?? '') !== '',
    ).length;
  }

  get isApproved(): boolean {
    return this.quiz?.status === 'APPROVED';
  }

  get canEdit(): boolean {
    return this.quiz !== null && !this.isApproved;
  }

  loadQuizzes(): void {
    this.loadingList = true;
    this.api.getQuizzes(this.noteId).subscribe({
      next: (quizzes) => {
        this.quizzes = quizzes;
        this.loadingList = false;
      },
      error: () => {
        this.loadingList = false;
        this.errorMessage = 'No se pudieron cargar las evaluaciones.';
      },
    });
  }

  generate(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    const payload: CreateQuizPayload = {
      noteId: this.noteId,
      title: value.title.trim(),
      difficulty: value.difficulty,
      questionCount: Number(value.questionCount),
    };

    this.errorMessage = null;
    this.generating = true;
    this.api.createQuiz(payload).subscribe({
      next: (quiz) => {
        this.generating = false;
        this.form.patchValue({ title: '' });
        this.showQuiz(quiz);
        this.loadQuizzes();
      },
      error: (error) => {
        this.generating = false;
        this.errorMessage = this.describeError(
          error,
          'No se pudo generar la evaluación.',
        );
      },
    });
  }

  open(quizId: number): void {
    this.errorMessage = null;
    this.loadingQuiz = true;
    this.api.getQuiz(quizId).subscribe({
      next: (quiz) => {
        this.loadingQuiz = false;
        this.showQuiz(quiz);
      },
      error: (error) => {
        this.loadingQuiz = false;
        this.errorMessage = this.describeError(
          error,
          'No se pudo cargar la evaluación.',
        );
      },
    });
  }

  selectAnswer(questionId: number, answer: string): void {
    this.answers = { ...this.answers, [questionId]: answer };
  }

  submit(): void {
    if (!this.quiz) {
      return;
    }

    const answers = this.questions
      .filter((question) => (this.answers[question.id] ?? '') !== '')
      .map((question) => ({
        questionId: question.id,
        answer: this.answers[question.id],
      }));

    if (answers.length === 0) {
      this.errorMessage = 'Respondé al menos una pregunta antes de enviar.';
      return;
    }

    this.errorMessage = null;
    this.submitting = true;
    this.api.submitQuiz(this.quiz.id, { answers }).subscribe({
      next: (result) => {
        this.submitting = false;
        this.result = result;
      },
      error: (error) => {
        this.submitting = false;
        this.errorMessage = this.describeError(
          error,
          'No se pudo calificar la evaluación.',
        );
      },
    });
  }

  retry(): void {
    this.result = null;
    this.answers = {};
  }

  startEdit(): void {
    if (!this.quiz || !this.canEdit) {
      return;
    }

    this.errorMessage = null;
    this.editTitle = this.quiz.title;
    this.editDifficulty = this.quiz.difficulty;
    this.editQuestions = this.questions.map((question) => ({
      id: question.id,
      questionType: question.questionType,
      prompt: question.prompt,
      options: this.optionsOf(question).map((option) => option),
      correctAnswer: question.correctAnswer,
      justification: question.justification ?? '',
    }));
    this.editing = true;
    this.confirmingApprove = false;
  }

  cancelEdit(): void {
    this.editing = false;
    this.editQuestions = [];
    this.errorMessage = null;
  }

  saveEdit(): void {
    if (!this.quiz) {
      return;
    }

    const title = this.editTitle.trim();
    if (title === '') {
      this.errorMessage = 'El título no puede quedar vacío.';
      return;
    }

    const payload: UpdateQuizPayload = {
      title,
      difficulty: this.editDifficulty,
      questions: this.editQuestions.map((question) => ({
        id: question.id,
        prompt: question.prompt.trim(),
        options: question.options.map((option) => option.trim()),
        correctAnswer: question.correctAnswer.trim(),
        justification: question.justification.trim(),
      })),
    };

    this.errorMessage = null;
    this.savingEdit = true;
    this.api.updateQuiz(this.quiz.id, payload).subscribe({
      next: (quiz) => {
        this.savingEdit = false;
        this.editing = false;
        this.editQuestions = [];
        this.showQuiz(quiz);
        this.loadQuizzes();
      },
      error: (error) => {
        this.savingEdit = false;
        this.errorMessage = this.describeError(
          error,
          'No se pudo guardar la evaluación.',
        );
      },
    });
  }

  askApprove(): void {
    this.confirmingApprove = true;
  }

  cancelApprove(): void {
    this.confirmingApprove = false;
  }

  approve(): void {
    if (!this.quiz) {
      return;
    }

    this.errorMessage = null;
    this.approving = true;
    this.api.approveQuiz(this.quiz.id).subscribe({
      next: (quiz) => {
        this.approving = false;
        this.confirmingApprove = false;
        this.showQuiz(quiz);
        this.loadQuizzes();
      },
      error: (error) => {
        this.approving = false;
        this.errorMessage = this.describeError(
          error,
          'No se pudo aprobar la evaluación.',
        );
      },
    });
  }

  backToList(): void {
    this.quiz = null;
    this.result = null;
    this.answers = {};
    this.editing = false;
    this.confirmingApprove = false;
    this.editQuestions = [];
    this.errorMessage = null;
  }

  optionsOf(question: QuizQuestion): string[] {
    if (question.optionsJson && question.optionsJson.length > 0) {
      return question.optionsJson;
    }
    return question.questionType === 'TF' ? ['Verdadero', 'Falso'] : [];
  }

  private showQuiz(quiz: Quiz): void {
    this.quiz = quiz;
    this.result = null;
    this.answers = {};
    this.editing = false;
    this.confirmingApprove = false;
  }

  private resetState(): void {
    this.quizzes = [];
    this.quiz = null;
    this.result = null;
    this.answers = {};
    this.editing = false;
    this.confirmingApprove = false;
    this.editQuestions = [];
    this.errorMessage = null;
    this.form.patchValue({ title: '' });
  }

  private describeError(error: unknown, fallback: string): string {
    const response = (error as { error?: { message?: string | string[] } })
      .error;
    const message = response?.message;
    if (Array.isArray(message)) {
      return message.join(' · ');
    }
    return message ?? fallback;
  }
}
