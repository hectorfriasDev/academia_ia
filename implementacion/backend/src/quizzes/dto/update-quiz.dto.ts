import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { QuestionType, QuizDifficulty } from '../../entities';

export class UpdateQuestionDto {
  @Type(() => Number)
  @IsInt({ message: 'id debe ser un entero' })
  @Min(1, { message: 'id debe ser mayor o igual a 1' })
  id: number;

  @IsOptional()
  @IsEnum(QuestionType, { message: 'questionType debe ser MCQ o TF' })
  questionType?: QuestionType;

  @IsOptional()
  @IsString({ message: 'prompt debe ser texto' })
  @IsNotEmpty({ message: 'prompt no puede estar vacío' })
  prompt?: string;

  @IsOptional()
  @IsArray({ message: 'options debe ser un arreglo' })
  @ArrayMinSize(2, { message: 'options debe tener al menos 2 opciones' })
  @IsString({ each: true, message: 'cada opción debe ser texto' })
  options?: string[];

  @IsOptional()
  @IsString({ message: 'correctAnswer debe ser texto' })
  @IsNotEmpty({ message: 'correctAnswer no puede estar vacío' })
  @MaxLength(255, {
    message: 'correctAnswer no puede superar los 255 caracteres',
  })
  correctAnswer?: string;

  @IsOptional()
  @IsString({ message: 'justification debe ser texto' })
  justification?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'orderIndex debe ser un entero' })
  @Min(1, { message: 'orderIndex debe ser mayor o igual a 1' })
  orderIndex?: number;
}

export class UpdateQuizDto {
  @IsOptional()
  @IsString({ message: 'title debe ser texto' })
  @IsNotEmpty({ message: 'title no puede estar vacío' })
  @MaxLength(200, { message: 'title no puede superar los 200 caracteres' })
  title?: string;

  @IsOptional()
  @IsEnum(QuizDifficulty, {
    message: 'difficulty debe ser BASIC, INTERMEDIATE o ADVANCED',
  })
  difficulty?: QuizDifficulty;

  @IsOptional()
  @IsArray({ message: 'questions debe ser un arreglo' })
  @ArrayMinSize(1, { message: 'questions debe tener al menos una pregunta' })
  @ValidateNested({ each: true })
  @Type(() => UpdateQuestionDto)
  questions?: UpdateQuestionDto[];
}
