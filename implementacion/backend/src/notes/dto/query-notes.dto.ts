import { Type } from 'class-transformer';
import { IsInt, IsOptional, Min } from 'class-validator';

export class QueryNotesDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'courseId debe ser un entero' })
  @Min(1, { message: 'courseId debe ser mayor o igual a 1' })
  courseId?: number;
}
