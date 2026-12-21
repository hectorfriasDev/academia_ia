import { Component, EventEmitter, Input, Output } from '@angular/core';
import { Course } from '../../models/course.model';

@Component({
  selector: 'app-course-list',
  standalone: true,
  templateUrl: './course-list.component.html',
})
export class CourseListComponent {
  @Input({ required: true }) courses: Course[] = [];
  @Input() selectedId: number | null = null;
  @Output() courseSelected = new EventEmitter<Course>();

  select(course: Course): void {
    this.courseSelected.emit(course);
  }
}
