import { QuestionType } from '../../entities';

export interface QuizAnswerResult {
  questionId: number;
  questionType: QuestionType;
  prompt: string;
  submittedAnswer: string;
  correctAnswer: string;
  justification: string | null;
  isCorrect: boolean;
}

export interface QuizResult {
  quizId: number;
  score: number;
  total: number;
  percentage: number;
  details: QuizAnswerResult[];
}
