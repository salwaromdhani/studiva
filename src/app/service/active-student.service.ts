import { Injectable, inject } from '@angular/core';
import { Observable, BehaviorSubject, finalize, of, shareReplay, tap } from 'rxjs';
import { Student } from '../model/student.model';
import { StudentService } from './student.service';

@Injectable({ providedIn: 'root' })
/** Partage la liste des profils et mémorise celui qui agit sur les fonctionnalités sociales. */
export class ActiveStudentService {
  private readonly studentService = inject(StudentService);
  private readonly storageKey = 'studiva.activeStudentId';
  private readonly studentsState = new BehaviorSubject<Student[]>([]);
  private readonly activeStudentState = new BehaviorSubject<Student | null>(null);
  private loadRequest?: Observable<Student[]>;
  private loaded = false;

  readonly students$ = this.studentsState.asObservable();
  readonly activeStudent$ = this.activeStudentState.asObservable();

  get students(): Student[] {
    return this.studentsState.value;
  }

  get activeStudent(): Student | null {
    return this.activeStudentState.value;
  }

  ensureLoaded(): Observable<Student[]> {
    // Réutilise la liste en mémoire ou partage une seule requête pendant le chargement initial.
    if (this.loaded) {
      return of(this.students);
    }

    if (!this.loadRequest) {
      this.loadRequest = this.studentService.getStudents().pipe(
        tap((students) => {
          this.studentsState.next(students);
          const storedId = Number(localStorage.getItem(this.storageKey));
          this.activeStudentState.next(
            students.find((student) => student.id === storedId) ?? null,
          );
          this.loaded = true;
        }),
        finalize(() => {
          this.loadRequest = undefined;
        }),
        shareReplay({ bufferSize: 1, refCount: false }),
      );
    }

    return this.loadRequest;
  }

  // La sélection est vérifiée contre la liste chargée avant d’être persistée.
  select(id: number | null): void {
    if (id === null) {
      localStorage.removeItem(this.storageKey);
      this.activeStudentState.next(null);
      return;
    }

    const student = this.students.find((item) => item.id === id);
    if (!student) {
      throw new Error('Le profil étudiant sélectionné est introuvable.');
    }

    localStorage.setItem(this.storageKey, String(student.id));
    this.activeStudentState.next(student);
  }
}
