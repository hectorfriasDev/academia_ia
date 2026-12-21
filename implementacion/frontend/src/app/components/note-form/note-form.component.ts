import {
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  ViewChild,
  inject,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Course } from '../../models/course.model';
import { CreateNotePayload, Note, SourceType } from '../../models/note.model';
import { ApiService } from '../../services/api.service';

const MAX_PDF_SIZE_BYTES = 10 * 1024 * 1024;
const PDF_MIME_TYPES = ['application/pdf', 'application/x-pdf'];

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

  @ViewChild('fileInput') fileInput?: ElementRef<HTMLInputElement>;

  readonly sourceTypes: SourceType[] = ['TEXT', 'PDF'];

  saving = false;
  errorMessage: string | null = null;
  fileError: string | null = null;
  selectedFile: File | null = null;

  readonly form = this.fb.nonNullable.group({
    courseId: [null as number | null, Validators.required],
    title: ['', [Validators.required, Validators.maxLength(200)]],
    sourceType: ['TEXT' as SourceType, Validators.required],
    rawText: ['', [Validators.required]],
  });

  get isPdfSource(): boolean {
    return this.form.controls.sourceType.value === 'PDF';
  }

  get selectedFileName(): string {
    return this.selectedFile?.name ?? '';
  }

  get fileSizeLabel(): string {
    if (!this.selectedFile) {
      return '';
    }
    const bytes = this.selectedFile.size;
    if (bytes >= 1024 * 1024) {
      return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
    }
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }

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

  onSourceTypeChange(): void {
    this.errorMessage = null;
    this.fileError = null;

    if (this.isPdfSource) {
      this.form.controls.rawText.clearValidators();
    } else {
      this.form.controls.rawText.setValidators(Validators.required);
      this.clearFile();
    }
    this.form.controls.rawText.updateValueAndValidity();
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;

    this.fileError = null;
    if (!file) {
      this.selectedFile = null;
      return;
    }

    const isPdf =
      PDF_MIME_TYPES.includes(file.type) ||
      file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      this.rejectFile(input, 'El archivo debe ser un PDF.');
      return;
    }

    if (file.size > MAX_PDF_SIZE_BYTES) {
      this.rejectFile(input, 'El PDF no puede superar los 10 MB.');
      return;
    }

    this.selectedFile = file;
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    this.errorMessage = null;

    if (value.sourceType === 'PDF') {
      if (!this.selectedFile) {
        this.fileError = 'Seleccioná un archivo PDF para continuar.';
        return;
      }

      const formData = new FormData();
      formData.append('courseId', String(value.courseId));
      formData.append('title', value.title.trim());
      formData.append('file', this.selectedFile, this.selectedFile.name);

      this.saving = true;
      this.api.createNoteFromPdf(formData).subscribe({
        next: (note) => {
          this.saving = false;
          this.resetForm();
          this.noteCreated.emit(note);
        },
        error: (error) => {
          this.saving = false;
          this.errorMessage = this.describeError(error);
        },
      });
      return;
    }

    const payload: CreateNotePayload = {
      courseId: value.courseId as number,
      title: value.title.trim(),
      sourceType: value.sourceType,
      rawText: value.rawText.trim(),
    };

    this.saving = true;
    this.api.createNote(payload).subscribe({
      next: (note) => {
        this.saving = false;
        this.resetForm();
        this.noteCreated.emit(note);
      },
      error: (error) => {
        this.saving = false;
        this.errorMessage = this.describeError(error);
      },
    });
  }

  private resetForm(): void {
    this.form.patchValue({ title: '', rawText: '' });
    this.clearFile();
  }

  private rejectFile(input: HTMLInputElement, message: string): void {
    this.selectedFile = null;
    this.fileError = message;
    input.value = '';
  }

  private clearFile(): void {
    this.selectedFile = null;
    this.fileError = null;
    if (this.fileInput) {
      this.fileInput.nativeElement.value = '';
    }
  }

  private describeError(error: unknown): string {
    const response = (
      error as { error?: { message?: string | string[] }; status?: number }
    ).error;
    const message = response?.message;
    if (Array.isArray(message)) {
      return message.join(' · ');
    }
    if (message) {
      return message;
    }
    if ((error as { status?: number }).status === 413) {
      return 'El PDF supera el límite de 10 MB.';
    }
    return 'No se pudo guardar el apunte.';
  }
}
