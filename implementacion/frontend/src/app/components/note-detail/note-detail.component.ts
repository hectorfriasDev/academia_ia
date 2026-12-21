import { Component, Input } from '@angular/core';
import { Note } from '../../models/note.model';

@Component({
  selector: 'app-note-detail',
  standalone: true,
  templateUrl: './note-detail.component.html',
})
export class NoteDetailComponent {
  @Input() note: Note | null = null;

  get tags(): string[] {
    return this.note?.tagsJson ?? [];
  }
}
