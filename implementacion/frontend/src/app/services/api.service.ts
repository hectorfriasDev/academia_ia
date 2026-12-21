import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Course } from '../models/course.model';
import { CreateNotePayload, Note } from '../models/note.model';

const API_URL = 'http://localhost:3000';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);

  getCourses(): Observable<Course[]> {
    return this.http.get<Course[]>(`${API_URL}/courses`);
  }

  getNotes(courseId?: number): Observable<Note[]> {
    let params = new HttpParams();
    if (courseId !== undefined) {
      params = params.set('courseId', courseId);
    }
    return this.http.get<Note[]>(`${API_URL}/notes`, { params });
  }

  getNote(id: number): Observable<Note> {
    return this.http.get<Note>(`${API_URL}/notes/${id}`);
  }

  createNote(payload: CreateNotePayload): Observable<Note> {
    return this.http.post<Note>(`${API_URL}/notes`, payload);
  }
}
