import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsInt,
  IsNotEmpty,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';

export class SubmitAnswerDto {
  @Type(() => Number)
  @IsInt({ message: 'questionId debe ser un entero' })
  @Min(1, { message: 'questionId debe ser mayor o igual a 1' })
  questionId: number;

  @IsString({ message: 'answer debe ser texto' })
  @IsNotEmpty({ message: 'answer no puede estar vacío' })
  answer: string;
}

export class SubmitQuizDto {
  @IsArray({ message: 'answers debe ser un arreglo' })
  @ArrayMinSize(1, { message: 'answers debe tener al menos una respuesta' })
  @ValidateNested({ each: true })
  @Type(() => SubmitAnswerDto)
  answers: SubmitAnswerDto[];
}
