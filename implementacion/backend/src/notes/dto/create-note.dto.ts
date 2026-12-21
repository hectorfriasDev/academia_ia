import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsString,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { SourceType } from '../../entities';

export class CreateNoteDto {
  @Type(() => Number)
  @IsInt({ message: 'courseId debe ser un entero' })
  @Min(1, { message: 'courseId debe ser mayor o igual a 1' })
  courseId: number;

  @IsString({ message: 'title debe ser texto' })
  @IsNotEmpty({ message: 'title no puede estar vacío' })
  @MaxLength(200, { message: 'title no puede superar los 200 caracteres' })
  title: string;

  @IsEnum(SourceType, { message: 'sourceType debe ser PDF o TEXT' })
  sourceType: SourceType;

  @IsString({ message: 'rawText debe ser texto' })
  @MinLength(1, { message: 'rawText no puede estar vacío' })
  rawText: string;
}
