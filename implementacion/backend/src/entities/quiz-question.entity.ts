import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Quiz } from './quiz.entity';

export enum QuestionType {
  MCQ = 'MCQ',
  TF = 'TF',
}

@Entity('quiz_questions')
export class QuizQuestion {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'quiz_id', type: 'int' })
  quizId: number;

  @Column({ name: 'question_type', type: 'enum', enum: QuestionType })
  questionType: QuestionType;

  @Column({ type: 'text' })
  prompt: string;

  @Column({ name: 'options_json', type: 'json', nullable: true })
  optionsJson: string[] | null;

  @Column({ name: 'correct_answer', type: 'varchar', length: 255 })
  correctAnswer: string;

  @Column({ type: 'text', nullable: true })
  justification: string | null;

  @Column({ name: 'order_index', type: 'int', default: 1 })
  orderIndex: number;

  @ManyToOne(() => Quiz, (quiz) => quiz.questions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'quiz_id' })
  quiz: Quiz;
}
