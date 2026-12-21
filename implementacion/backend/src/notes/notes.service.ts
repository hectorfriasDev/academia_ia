import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AiService } from '../ai/ai.service';
import { Course, Note } from '../entities';
import { CreateNoteDto } from './dto/create-note.dto';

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
    const course = await this.coursesRepository.findOne({
      where: { id: dto.courseId },
    });
    if (!course) {
      throw new NotFoundException(`Curso ${dto.courseId} no encontrado`);
    }

    const { summary, tags } = await this.aiService.summarizeAndTag(dto.rawText);

    const note = this.notesRepository.create({
      courseId: dto.courseId,
      title: dto.title,
      sourceType: dto.sourceType,
      rawText: dto.rawText,
      summary,
      tagsJson: tags,
    });

    return this.notesRepository.save(note);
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
}
