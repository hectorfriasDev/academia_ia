import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AiService } from '../ai/ai.service';
import { Course, Note, SourceType } from '../entities';
import { CreateNoteDto } from './dto/create-note.dto';
import { UploadNoteDto } from './dto/upload-note.dto';

@Injectable()
export class NotesService {
  constructor(
    @InjectRepository(Note)
    private readonly notesRepository: Repository<Note>,
    @InjectRepository(Course)
    private readonly coursesRepository: Repository<Course>,
    private readonly aiService: AiService,
  ) {}

  async create(dto: CreateNoteDto): Promise<Note> {
    return this.persistNote(
      dto.courseId,
      dto.title,
      dto.sourceType,
      dto.rawText,
    );
  }

  async createFromPdf(dto: UploadNoteDto, rawText: string): Promise<Note> {
    return this.persistNote(dto.courseId, dto.title, SourceType.PDF, rawText);
  }

  findAll(courseId?: number): Promise<Note[]> {
    return this.notesRepository.find({
      where: courseId ? { courseId } : {},
      order: { createdAt: 'DESC', id: 'DESC' },
    });
  }

  async findOne(id: number): Promise<Note> {
    const note = await this.notesRepository.findOne({ where: { id } });
    if (!note) {
      throw new NotFoundException(`Apunte ${id} no encontrado`);
    }
    return note;
  }

  private async persistNote(
    courseId: number,
    title: string,
    sourceType: SourceType,
    rawText: string,
  ): Promise<Note> {
    const course = await this.coursesRepository.findOne({
      where: { id: courseId },
    });
    if (!course) {
      throw new NotFoundException(`Curso ${courseId} no encontrado`);
    }

    const { summary, tags } = await this.aiService.summarizeAndTag(rawText);

    const note = this.notesRepository.create({
      courseId,
      title,
      sourceType,
      rawText,
      summary,
      tagsJson: tags,
    });

    return this.notesRepository.save(note);
  }
}
