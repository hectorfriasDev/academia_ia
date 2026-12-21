import { Component, Input } from '@angular/core';
import { Note } from '../../models/note.model';
import { QuizPanelComponent } from '../quiz-panel/quiz-panel.component';

@Component({
  selector: 'app-note-detail',
  standalone: true,
  imports: [QuizPanelComponent],
  templateUrl: './note-detail.component.html',
})
export class NoteDetailComponent {
  @Input() note: Note | null = null;

  get tags(): string[] {
    return this.note?.tagsJson ?? [];
  }
}
