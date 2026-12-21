export type QuizDifficulty = 'BASIC' | 'INTERMEDIATE' | 'ADVANCED';
export type QuizStatus = 'DRAFT' | 'APPROVED';
export type QuestionType = 'MCQ' | 'TF';

export interface QuizQuestion {
  id: number;
  quizId: number;
  questionType: QuestionType;
  prompt: string;
  optionsJson: string[] | null;
  correctAnswer: string;
  justification: string | null;
  orderIndex: number;
}

export interface Quiz {
  id: number;
  noteId: number;
  title: string;
  difficulty: QuizDifficulty;
  status: QuizStatus;
  createdAt: string;
  approvedAt: string | null;
  questions?: QuizQuestion[];
}

export interface CreateQuizPayload {
  noteId: number;
  title: string;
  difficulty: QuizDifficulty;
  questionCount: number;
}

export interface UpdateQuestionPayload {
  id: number;
  prompt: string;
  options?: string[];
  correctAnswer: string;
  justification?: string;
}

export interface UpdateQuizPayload {
  title?: string;
  difficulty?: QuizDifficulty;
  questions?: UpdateQuestionPayload[];
}

export interface SubmitAnswerPayload {
  questionId: number;
  answer: string;
}

export interface SubmitQuizPayload {
  answers: SubmitAnswerPayload[];
}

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
