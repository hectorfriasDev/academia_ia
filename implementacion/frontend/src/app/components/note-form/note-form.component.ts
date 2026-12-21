import {
  Component,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  inject,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Course } from '../../models/course.model';
import { CreateNotePayload, Note, SourceType } from '../../models/note.model';
import { ApiService } from '../../services/api.service';

@Component({
  selector: 'app-note-form',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './note-form.component.html',
})
export class NoteFormComponent implements OnChanges {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(ApiService);

  @Input({ required: true }) courses: Course[] = [];
  @Input() selectedCourseId: number | null = null;
  @Output() courseChanged = new EventEmitter<Course>();
  @Output() noteCreated = new EventEmitter<Note>();

  readonly sourceTypes: SourceType[] = ['TEXT', 'PDF'];

  saving = false;
  errorMessage: string | null = null;

  readonly form = this.fb.nonNullable.group({
    courseId: [null as number | null, Validators.required],
    title: ['', [Validators.required, Validators.maxLength(200)]],
    sourceType: ['TEXT' as SourceType, Validators.required],
    rawText: ['', [Validators.required]],
  });

  ngOnChanges(): void {
    if (this.selectedCourseId !== null) {
      this.form.patchValue({ courseId: this.selectedCourseId });
    }
  }

  onCourseChange(): void {
    const courseId = this.form.controls.courseId.value;
    const course = this.courses.find((item) => item.id === courseId);
    if (course) {
      this.courseChanged.emit(course);
    }
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    const payload: CreateNotePayload = {
      courseId: value.courseId as number,
      title: value.title.trim(),
      sourceType: value.sourceType,
      rawText: value.rawText.trim(),
    };

    this.errorMessage = null;
    this.saving = true;
    this.api.createNote(payload).subscribe({
      next: (note) => {
        this.saving = false;
        this.form.patchValue({ title: '', rawText: '' });
        this.noteCreated.emit(note);
      },
      error: (error) => {
        this.saving = false;
        this.errorMessage = this.describeError(error);
      },
    });
  }

  private describeError(error: unknown): string {
    const response = (error as { error?: { message?: string | string[] } }).error;
    const message = response?.message;
    if (Array.isArray(message)) {
      return message.join(' · ');
    }
    return message ?? 'No se pudo guardar el apunte.';
  }
}
