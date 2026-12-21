import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Note } from '../entities';
import { CreateNoteDto } from './dto/create-note.dto';
import { QueryNotesDto } from './dto/query-notes.dto';
import { UploadNoteDto } from './dto/upload-note.dto';
import { NotesService } from './notes.service';
import { extractPdfText } from './pdf-text.extractor';

const MAX_PDF_SIZE_BYTES = 10 * 1024 * 1024;
const PDF_MIME_TYPES = ['application/pdf', 'application/x-pdf'];

@Controller('notes')
export class NotesController {
  constructor(private readonly notesService: NotesService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() dto: CreateNoteDto): Promise<Note> {
    return this.notesService.create(dto);
  }

  @Post('upload')
  @HttpCode(HttpStatus.CREATED)
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: MAX_PDF_SIZE_BYTES },
      fileFilter: (_req, file, callback) => {
        const isPdf =
          PDF_MIME_TYPES.includes(file.mimetype) ||
          file.originalname.toLowerCase().endsWith('.pdf');
        if (!isPdf) {
          callback(
            new BadRequestException('El archivo subido debe ser un PDF.'),
            false,
          );
          return;
        }
        callback(null, true);
      },
    }),
  )
  async upload(
    @UploadedFile() file: Express.Multer.File | undefined,
    @Body() dto: UploadNoteDto,
  ): Promise<Note> {
    if (!file) {
      throw new BadRequestException(
        'Debés adjuntar un archivo PDF en el campo "file".',
      );
    }

    if (file.size > MAX_PDF_SIZE_BYTES) {
      throw new BadRequestException('El PDF supera el límite de 10 MB.');
    }

    const rawText = await extractPdfText(file.buffer);
    return this.notesService.createFromPdf(dto, rawText);
  }

  @Get()
  findAll(@Query() query: QueryNotesDto): Promise<Note[]> {
    return this.notesService.findAll(query.courseId);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number): Promise<Note> {
    return this.notesService.findOne(id);
  }
}
