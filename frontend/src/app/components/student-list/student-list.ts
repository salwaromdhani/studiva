import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { StudentCard } from '../student-card/student-card';
import { StudentSearchPipe } from '../../pipes/student-search-pipe';
import { Student } from '../../model/student';
import { StudentService } from '../../service/student.service';
import { AnneeEtude, FILIERES, NiveauEtude, anneesPourNiveau, filieresPourNiveau } from '../../model/filieres';

/** Charge et filtre les profils, puis transmet les suppressions demandées par les cartes. */
@Component({
  imports: [CommonModule, FormsModule, RouterLink, StudentCard, StudentSearchPipe],
  standalone: true,
  styleUrl: './student-list.scss',
  templateUrl: './student-list.html',
})
export class StudentListPage implements OnInit {
  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly studentService = inject(StudentService);

  students: Student[] = [];
  searchQuery = '';
  niveauFilter: NiveauEtude | '' = '';
  anneeFilter: AnneeEtude | '' = '';
  filiereFilter = '';
  readonly niveaux = FILIERES;
  readonly toutesAnnees: readonly AnneeEtude[] = ['L1', 'L2', 'L3', 'M1', 'M2'];
  readonly toutesFilieres = FILIERES.flatMap((programme) => [...programme.specialites]);
  loading = true;
  errorMessage = '';
  successMessage = '';
  deleteError = '';

  get contactCount(): number {
    return this.students.filter((student) => student.email.trim().length > 0).length;
  }

  get latestRegistration(): string | null {
    return this.students
      .map((student) => student.dateInscription)
      .filter(Boolean)
      .sort((left, right) => right.localeCompare(left))[0] ?? null;
  }

  get anneesDisponibles(): readonly AnneeEtude[] {
    return this.niveauFilter ? anneesPourNiveau(this.niveauFilter) : this.toutesAnnees;
  }

  get filieresDisponibles(): readonly string[] {
    return this.niveauFilter ? filieresPourNiveau(this.niveauFilter) : this.toutesFilieres;
  }

  onNiveauFilterChange(): void {
    // Un changement de niveau invalide les filtres année/filière devenus incompatibles.
    if (this.anneeFilter && !this.anneesDisponibles.includes(this.anneeFilter)) {
      this.anneeFilter = '';
    }
    if (this.filiereFilter && !this.filieresDisponibles.includes(this.filiereFilter)) {
      this.filiereFilter = '';
    }
  }

  ngOnInit(): void {
    this.loadStudents();
  }

  loadStudents(): void {
    // L’écran distingue explicitement le chargement, l’erreur API et la liste reçue.
    this.loading = true;
    this.errorMessage = '';
    this.studentService.getStudents().subscribe({
      next: (students) => {
        this.students = students;
        this.loading = false;
        this.changeDetector.markForCheck();
      },
      error: () => {
        this.errorMessage = 'Impossible de charger les étudiants. Vérifiez que le serveur est disponible.';
        this.loading = false;
        this.changeDetector.markForCheck();
      },
    });
  }

  deleteStudent(id: number): void {
    // La suppression exige une confirmation et ne retire la carte qu’après succès de l’API.
    const student = this.students.find((item) => item.id === id);
    if (!student || !window.confirm(`Supprimer le profil de ${student.prenom} ${student.nom} ?`)) {
      return;
    }

    this.successMessage = '';
    this.deleteError = '';
    this.studentService.deleteStudent(id).subscribe({
      next: () => {
        this.students = this.students.filter((item) => item.id !== id);
        this.successMessage = 'Le profil a été supprimé.';
        this.changeDetector.markForCheck();
      },
      error: () => {
        // Message séparé : la liste reste affichée même si la suppression échoue.
        this.deleteError = 'La suppression a échoué. Le profil n’a pas été supprimé.';
        this.changeDetector.markForCheck();
      },
    });
  }
}