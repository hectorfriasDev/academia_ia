import { Type } from 'class-transformer';
import { IsInt, IsNotEmpty, IsString, MaxLength, Min } from 'class-validator';

export class UploadNoteDto {
  @Type(() => Number)
  @IsInt({ message: 'courseId debe ser un entero' })
  @Min(1, { message: 'courseId debe ser mayor o igual a 1' })
  courseId: number;

  @IsString({ message: 'title debe ser texto' })
  @IsNotEmpty({ message: 'title no puede estar vacío' })
  @MaxLength(200, { message: 'title no puede superar los 200 caracteres' })
  title: string;
}
