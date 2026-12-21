import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Course } from './course.entity';

export enum SourceType {
  PDF = 'PDF',
  TEXT = 'TEXT',
}

@Entity('notes')
export class Note {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'course_id', type: 'int' })
  courseId: number;

  @Column({ type: 'varchar', length: 200 })
  title: string;

  @Column({ name: 'source_type', type: 'enum', enum: SourceType })
  sourceType: SourceType;

  @Column({ name: 'raw_text', type: 'longtext' })
  rawText: string;

  @Column({ type: 'text', nullable: true })
  summary: string | null;

  @Column({ name: 'tags_json', type: 'json', nullable: true })
  tagsJson: string[] | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @ManyToOne(() => Course, (course) => course.notes, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'course_id' })
  course: Course;
}
