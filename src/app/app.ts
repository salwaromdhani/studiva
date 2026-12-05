import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { ActiveStudentService } from './service/active-student.service';
import { Student } from './model/student.model';
import { getStudentPhotoUrl } from './shared/student-photo';

/** Fournit la navigation commune et synchronise le profil utilisé par les actions sociales. */
@Component({
  imports: [CommonModule, RouterLink, RouterLinkActive, RouterOutlet],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App implements OnInit {
  private readonly router = inject(Router);
  private readonly activeStudentService = inject(ActiveStudentService);
  private readonly changeDetector = inject(ChangeDetectorRef);

  students: Student[] = [];
  activeStudentId = '';
  profileLoading = true;
  profileError = '';

  get currentSection(): string {
    const path = this.router.url.split(/[?#]/, 1)[0].replace(/\/+$/, '');

    if (path === '/agenda') {
      return 'Agenda du campus';
    }
    if (path === '/fil-actualite') {
      return 'Fil d’actualité';
    }
    if (path === '/messages') {
      return 'Messages privés';
    }
    if (path === '/etudiants/nouveau') {
      return 'Créer un profil étudiant';
    }
    if (/^\/etudiants\/\d+\/modifier$/.test(path)) {
      return 'Modifier un profil étudiant';
    }
    if (/^\/etudiants\/\d+$/.test(path)) {
      return 'Profil étudiant';
    }
    return 'Communauté étudiante';
  }

  // La classe du shell permet d’isoler la navigation mobile propre au fil d’actualité.
  get isFeedPage(): boolean {
    return this.router.url.split(/[?#]/, 1)[0].replace(/\/+$/, '') === '/fil-actualite';
  }

  get activeStudentInitials(): string {
    const activeStudent = this.students.find(
      (student) => String(student.id) === this.activeStudentId,
    );

    if (!activeStudent) {
      return 'S';
    }

    return `${activeStudent.prenom.trim().charAt(0)}${activeStudent.nom.trim().charAt(0)}`.toUpperCase();
  }

  get activeStudentPhotoUrl(): string | undefined {
    const activeStudent = this.students.find(
      (student) => String(student.id) === this.activeStudentId,
    );

    return activeStudent
      ? getStudentPhotoUrl(activeStudent.email, activeStudent.imageUrl)
      : undefined;
  }

  isActiveStudent(student: Student): boolean {
    return String(student.id) === this.activeStudentId;
  }

  ngOnInit(): void {
    // Charge les profils une seule fois et restaure le profil social choisi dans ce navigateur.
    this.activeStudentService.ensureLoaded().subscribe({
      next: (students) => {
        this.students = students;
        this.activeStudentId = String(this.activeStudentService.activeStudent?.id ?? '');
        this.profileLoading = false;
        this.changeDetector.markForCheck();
      },
      error: () => {
        this.profileError = 'Impossible de charger les profils pour les actions sociales.';
        this.profileLoading = false;
        this.changeDetector.markForCheck();
      },
    });
  }

  selectActiveStudent(event: Event): void {
    // Le select natif fournit une chaîne; le service persiste l’identifiant numérique correspondant.
    const value = (event.target as HTMLSelectElement).value;
    const id = value ? Number(value) : null;
    this.activeStudentService.select(id);
    this.activeStudentId = value;
  }
}
