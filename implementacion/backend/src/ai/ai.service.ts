import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { QuestionType, QuizDifficulty } from '../entities';

export interface AiSummary {
  summary: string;
  tags: string[];
}

export interface AiQuizQuestion {
  questionType: QuestionType;
  prompt: string;
  options: string[] | null;
  correctAnswer: string;
  justification: string;
}

export interface AiQuiz {
  questions: AiQuizQuestion[];
}

const DEFAULT_MODEL = 'MiniMax-Text-01';

const MOCK_SUMMARY =
  'Resumen de ejemplo (modo mock): el apunte describe los conceptos clave del tema, ' +
  'con definiciones principales, procedimiento a seguir y recomendaciones de aplicación.';

const MOCK_TAGS = ['ejemplo', 'academia-interna', 'modo-mock'];

const SYSTEM_PROMPT = [
  'Eres un asistente que resume apuntes de una academia interna.',
  'Responde EXCLUSIVAMENTE con un objeto JSON, sin texto adicional, sin markdown y sin cercas.',
  'Formato exacto: {"summary": "resumen de 3 a 5 frases en español", "tags": ["tag1", "tag2", "tag3"]}.',
  'Los tags deben ser palabras clave cortas (entre 3 y 5 tags).',
].join(' ');

const QUIZ_SYSTEM_PROMPT = [
  'Eres un asistente que redacta evaluaciones para una academia interna a partir de un apunte.',
  'Responde EXCLUSIVAMENTE con un objeto JSON, sin texto adicional, sin markdown y sin cercas.',
  'Formato exacto: {"questions": [{"questionType": "MCQ" | "TF", "prompt": "enunciado en español",',
  '"options": ["opción A", "opción B", "opción C", "opción D"], "correctAnswer": "respuesta correcta",',
  '"justification": "explicación breve en español"}]}.',
  'Para "MCQ" incluye exactamente 4 opciones y correctAnswer debe coincidir con una de ellas.',
  'Para "TF" options debe ser ["Verdadero", "Falso"] y correctAnswer debe ser "Verdadero" o "Falso".',
  'Cada pregunta debe tener justification no vacía.',
].join(' ');

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);

  constructor(private readonly config: ConfigService) {}

  get isMock(): boolean {
    const flag = this.config.get<string>('AI_MOCK');
    return flag === 'true' || flag === '1';
  }

  async summarizeAndTag(rawText: string): Promise<AiSummary> {
    if (this.isMock) {
      this.logger.log('AI_MOCK=true: devolviendo resumen y tags de ejemplo');
      return { summary: MOCK_SUMMARY, tags: [...MOCK_TAGS] };
    }

    const content = await this.callMiniMax(SYSTEM_PROMPT, rawText);
    return this.parseSummary(content);
  }

  async generateQuiz(
    rawText: string,
    difficulty: QuizDifficulty,
    questionCount: number,
  ): Promise<AiQuiz> {
    if (this.isMock) {
      this.logger.log(
        `AI_MOCK=true: devolviendo ${questionCount} preguntas de ejemplo (${difficulty})`,
      );
      return { questions: this.mockQuestions(questionCount) };
    }

    const userPrompt = [
      `Dificultad: ${difficulty}.`,
      `Cantidad de preguntas: ${questionCount}.`,
      'Alterna entre preguntas MCQ y TF.',
      'Apunte:',
      rawText,
    ].join('\n');

    const content = await this.callMiniMax(QUIZ_SYSTEM_PROMPT, userPrompt);
    return this.parseQuiz(content);
  }

  private mockQuestions(questionCount: number): AiQuizQuestion[] {
    const questions: AiQuizQuestion[] = [];

    for (let index = 0; index < questionCount; index += 1) {
      const order = index + 1;

      if (index % 2 === 0) {
        questions.push({
          questionType: QuestionType.MCQ,
          prompt: `Pregunta de ejemplo ${order} (modo mock): ¿cuál es el concepto principal del apunte?`,
          options: [
            `Opción A de la pregunta ${order}`,
            `Opción B de la pregunta ${order}`,
            `Opción C de la pregunta ${order}`,
            `Opción D de la pregunta ${order}`,
          ],
          correctAnswer: `Opción A de la pregunta ${order}`,
          justification: `Justificación de ejemplo para la pregunta ${order}: la opción A es la correcta en modo mock.`,
        });
      } else {
        questions.push({
          questionType: QuestionType.TF,
          prompt: `Pregunta de ejemplo ${order} (modo mock): el apunte describe un procedimiento aplicable.`,
          options: ['Verdadero', 'Falso'],
          correctAnswer: 'Verdadero',
          justification: `Justificación de ejemplo para la pregunta ${order}: la afirmación es verdadera en modo mock.`,
        });
      }
    }

    return questions;
  }

  private async callMiniMax(
    systemPrompt: string,
    userContent: string,
  ): Promise<string> {
    const apiKey = this.config.get<string>('MINIMAX_API_KEY');
    const baseUrl = this.config.get<string>('MINIMAX_BASE_URL');
    const model = this.config.get<string>('MINIMAX_MODEL') ?? DEFAULT_MODEL;

    if (!apiKey || !baseUrl) {
      throw new ServiceUnavailableException(
        'Faltan MINIMAX_API_KEY o MINIMAX_BASE_URL para llamar a la IA real',
      );
    }

    const endpoint = `${baseUrl.replace(/\/+$/, '')}/chat/completions`;

    let response: Response;
    try {
      response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userContent },
          ],
        }),
      });
    } catch (error) {
      this.logger.error(
        `Error de red al llamar a MiniMax: ${(error as Error).message}`,
      );
      throw new ServiceUnavailableException(
        'No se pudo contactar al proveedor de IA',
      );
    }

    if (!response.ok) {
      const body = await response.text();
      this.logger.error(`MiniMax respondió ${response.status}: ${body}`);
      throw new ServiceUnavailableException(
        `El proveedor de IA respondió con estado ${response.status}`,
      );
    }

    const payload = (await response.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const content = payload.choices?.[0]?.message?.content;

    if (!content) {
      this.logger.error('MiniMax devolvió una respuesta vacía');
      throw new ServiceUnavailableException(
        'El proveedor de IA devolvió una respuesta vacía',
      );
    }

    return content;
  }

  private parseSummary(content: string): AiSummary {
    const candidate = this.extractJson(content);

    try {
      const parsed = JSON.parse(candidate) as {
        summary?: string;
        tags?: unknown;
      };
      const summary =
        typeof parsed.summary === 'string' ? parsed.summary.trim() : '';
      const tags = Array.isArray(parsed.tags)
        ? parsed.tags.filter(
            (tag): tag is string =>
              typeof tag === 'string' && tag.trim() !== '',
          )
        : [];

      if (summary === '' || tags.length === 0) {
        throw new Error('Faltan summary o tags en la respuesta de la IA');
      }

      return { summary, tags };
    } catch (error) {
      this.logger.error(
        `No se pudo parsear la respuesta de la IA: ${(error as Error).message}`,
      );
      throw new ServiceUnavailableException(
        'La respuesta de la IA no tiene el formato esperado',
      );
    }
  }

  private parseQuiz(content: string): AiQuiz {
    const candidate = this.extractJson(content);

    let parsed: { questions?: unknown };
    try {
      parsed = JSON.parse(candidate) as { questions?: unknown };
    } catch (error) {
      this.logger.error(
        `No se pudo parsear el quiz de la IA: ${(error as Error).message}`,
      );
      throw new ServiceUnavailableException(
        'La respuesta de la IA no tiene el formato esperado',
      );
    }

    const rawQuestions = Array.isArray(parsed.questions)
      ? parsed.questions
      : [];
    const questions: AiQuizQuestion[] = [];

    for (const raw of rawQuestions) {
      const question = this.normalizeQuestion(raw);
      if (question) {
        questions.push(question);
      }
    }

    if (questions.length === 0) {
      this.logger.error('La IA no devolvió preguntas válidas');
      throw new ServiceUnavailableException(
        'La respuesta de la IA no tiene el formato esperado',
      );
    }

    return { questions };
  }

  private normalizeQuestion(raw: unknown): AiQuizQuestion | null {
    if (typeof raw !== 'object' || raw === null) {
      return null;
    }

    const value = raw as {
      questionType?: unknown;
      prompt?: unknown;
      options?: unknown;
      correctAnswer?: unknown;
      justification?: unknown;
    };

    const prompt = typeof value.prompt === 'string' ? value.prompt.trim() : '';
    const correctAnswer =
      typeof value.correctAnswer === 'string' ? value.correctAnswer.trim() : '';
    const justification =
      typeof value.justification === 'string' ? value.justification.trim() : '';

    if (prompt === '' || correctAnswer === '') {
      return null;
    }

    const questionType =
      value.questionType === QuestionType.TF
        ? QuestionType.TF
        : QuestionType.MCQ;

    if (questionType === QuestionType.TF) {
      const normalizedAnswer = this.normalizeTrueFalse(correctAnswer);
      if (!normalizedAnswer) {
        return null;
      }

      return {
        questionType,
        prompt,
        options: ['Verdadero', 'Falso'],
        correctAnswer: normalizedAnswer,
        justification,
      };
    }

    const options = Array.isArray(value.options)
      ? value.options
          .filter((option): option is string => typeof option === 'string')
          .map((option) => option.trim())
          .filter((option) => option !== '')
      : [];

    if (options.length < 2) {
      return null;
    }

    return {
      questionType,
      prompt,
      options,
      correctAnswer,
      justification,
    };
  }

  private normalizeTrueFalse(answer: string): 'Verdadero' | 'Falso' | null {
    const normalized = answer.trim().toLowerCase();

    if (['verdadero', 'true', 'v'].includes(normalized)) {
      return 'Verdadero';
    }

    if (['falso', 'false', 'f'].includes(normalized)) {
      return 'Falso';
    }

    return null;
  }

  private extractJson(content: string): string {
    const withoutFences = content
      .replace(/```json/gi, '')
      .replace(/```/g, '')
      .trim();

    const start = withoutFences.indexOf('{');
    const end = withoutFences.lastIndexOf('}');

    if (start === -1 || end === -1 || end < start) {
      return withoutFences;
    }

    return withoutFences.slice(start, end + 1);
  }
}
