import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { QuizDifficulty } from '../../entities';

export class CreateQuizDto {
  @Type(() => Number)
  @IsInt({ message: 'noteId debe ser un entero' })
  @Min(1, { message: 'noteId debe ser mayor o igual a 1' })
  noteId: number;

  @IsString({ message: 'title debe ser texto' })
  @IsNotEmpty({ message: 'title no puede estar vacío' })
  @MaxLength(200, { message: 'title no puede superar los 200 caracteres' })
  title: string;

  @IsEnum(QuizDifficulty, {
    message: 'difficulty debe ser BASIC, INTERMEDIATE o ADVANCED',
  })
  difficulty: QuizDifficulty;

  @Type(() => Number)
  @IsInt({ message: 'questionCount debe ser un entero' })
  @Min(1, { message: 'questionCount debe ser mayor o igual a 1' })
  @Max(20, { message: 'questionCount no puede superar 20' })
  questionCount: number;
}
