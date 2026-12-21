import { Type } from 'class-transformer';
import { IsInt, IsOptional, Min } from 'class-validator';

export class QueryQuizzesDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'noteId debe ser un entero' })
  @Min(1, { message: 'noteId debe ser mayor o igual a 1' })
  noteId?: number;
}
