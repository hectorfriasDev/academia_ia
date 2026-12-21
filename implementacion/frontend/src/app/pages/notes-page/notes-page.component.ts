import { Component, OnInit, inject } from '@angular/core';
import { CourseListComponent } from '../../components/course-list/course-list.component';
import { NoteDetailComponent } from '../../components/note-detail/note-detail.component';
import { NoteFormComponent } from '../../components/note-form/note-form.component';
import { Course } from '../../models/course.model';
import { Note } from '../../models/note.model';
import { ApiService } from '../../services/api.service';

@Component({
  selector: 'app-notes-page',
  standalone: true,
  imports: [CourseListComponent, NoteFormComponent, NoteDetailComponent],
  templateUrl: './notes-page.component.html',
})
export class NotesPageComponent implements OnInit {
  private readonly api = inject(ApiService);

  courses: Course[] = [];
  notes: Note[] = [];
  selectedCourse: Course | null = null;
  selectedNote: Note | null = null;

  loadingCourses = false;
  loadingNotes = false;
  errorMessage: string | null = null;

  ngOnInit(): void {
    this.loadCourses();
  }

  loadCourses(): void {
    this.loadingCourses = true;
    this.errorMessage = null;
    this.api.getCourses().subscribe({
      next: (courses) => {
        this.courses = courses;
        this.loadingCourses = false;
        if (courses.length > 0) {
          this.selectCourse(courses[0]);
        }
      },
      error: () => {
        this.loadingCourses = false;
        this.errorMessage = 'No se pudieron cargar los cursos.';
      },
    });
  }

  selectCourse(course: Course): void {
    this.selectedCourse = course;
    this.selectedNote = null;
    this.loadNotes();
  }

  loadNotes(preferredId?: number): void {
    this.loadingNotes = true;
    this.errorMessage = null;
    const courseId = this.selectedCourse?.id;

    this.api.getNotes(courseId).subscribe({
      next: (notes) => {
        this.notes = notes;
        this.loadingNotes = false;

        const target =
          preferredId !== undefined
            ? notes.find((note) => note.id === preferredId)
            : notes[0];

        if (target) {
          this.selectNote(target);
        } else {
          this.selectedNote = null;
        }
      },
      error: () => {
        this.loadingNotes = false;
        this.errorMessage = 'No se pudieron cargar los apuntes.';
      },
    });
  }

  reload(): void {
    this.loadNotes(this.selectedNote?.id);
  }

  selectNote(note: Note): void {
    this.api.getNote(note.id).subscribe({
      next: (detail) => {
        this.selectedNote = detail;
      },
      error: () => {
        this.errorMessage = 'No se pudo cargar el apunte seleccionado.';
      },
    });
  }

  onNoteCreated(note: Note): void {
    this.selectedNote = note;
    this.loadNotes(note.id);
  }
}
