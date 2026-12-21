import { Component } from '@angular/core';
import { NotesPageComponent } from './pages/notes-page/notes-page.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [NotesPageComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
})
export class AppComponent {}
