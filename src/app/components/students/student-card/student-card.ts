import { DatePipe, NgIf } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Student } from '../../../model/student.model';
import { getStudentPhotoUrl } from '../../../shared/student-photo';

@Component({
  imports: [DatePipe, NgIf, RouterLink],
  selector: 'app-student-card',
  standalone: true,
  styleUrl: './student-card.scss',
  templateUrl: './student-card.html',
})
/** Présente un profil dans le répertoire et relaie au parent une demande de suppression. */
export class StudentCard {
  @Input({ required: true }) student!: Student;
  @Output() readonly remove = new EventEmitter<number>();

  get photoUrl(): string | undefined {
    return getStudentPhotoUrl(this.student.email, this.student.imageUrl);
  }

  get initials(): string {
    return `${this.student.prenom.charAt(0)}${this.student.nom.charAt(0)}`.toLocaleUpperCase('fr-FR');
  }
}
