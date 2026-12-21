import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Course } from '../models/course.model';
import { CreateNotePayload, Note } from '../models/note.model';
import {
  CreateQuizPayload,
  Quiz,
  QuizResult,
  SubmitQuizPayload,
  UpdateQuizPayload,
} from '../models/quiz.model';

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

  createNoteFromPdf(formData: FormData): Observable<Note> {
    return this.http.post<Note>(`${API_URL}/notes/upload`, formData);
  }

  getQuizzes(noteId?: number): Observable<Quiz[]> {
    let params = new HttpParams();
    if (noteId !== undefined) {
      params = params.set('noteId', noteId);
    }
    return this.http.get<Quiz[]>(`${API_URL}/quizzes`, { params });
  }

  getQuiz(id: number): Observable<Quiz> {
    return this.http.get<Quiz>(`${API_URL}/quizzes/${id}`);
  }

  createQuiz(payload: CreateQuizPayload): Observable<Quiz> {
    return this.http.post<Quiz>(`${API_URL}/quizzes`, payload);
  }

  submitQuiz(id: number, payload: SubmitQuizPayload): Observable<QuizResult> {
    return this.http.post<QuizResult>(
      `${API_URL}/quizzes/${id}/submit`,
      payload,
    );
  }

  updateQuiz(id: number, payload: UpdateQuizPayload): Observable<Quiz> {
    return this.http.patch<Quiz>(`${API_URL}/quizzes/${id}`, payload);
  }

  approveQuiz(id: number): Observable<Quiz> {
    return this.http.patch<Quiz>(`${API_URL}/quizzes/${id}/approve`, {});
  }
}
