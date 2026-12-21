export type SourceType = 'TEXT' | 'PDF';

export interface Note {
  id: number;
  courseId: number;
  title: string;
  sourceType: SourceType;
  rawText: string;
  summary: string | null;
  tagsJson: string[] | null;
  createdAt: string;
}

export interface CreateNotePayload {
  courseId: number;
  title: string;
  sourceType: SourceType;
  rawText: string;
}
