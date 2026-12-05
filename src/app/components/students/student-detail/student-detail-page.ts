import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Observable, forkJoin, finalize, map, of } from 'rxjs';
import { AbonnementService } from '../../../service/abonnement.service';
import { Abonnement } from '../../../model/abonnement.model';
import { Student } from '../../../model/student.model';
import { formatApiError } from '../../../shared/api-error-message';
import { getStudentPhotoUrl } from '../../../shared/student-photo';
import { ActiveStudentService } from '../../../service/active-student.service';
import { StudentService } from '../../../service/student.service';

/** Assemble le profil, ses statistiques d’abonnement et l’action suivre/ne plus suivre. */
@Component({
  imports: [CommonModule, RouterLink],
  standalone: true,
  styleUrl: './student-detail-page.scss',
  templateUrl: './student-detail-page.html',
})
export class StudentDetailPage implements OnInit {
  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);
  private readonly abonnementService = inject(AbonnementService);
  private readonly activeStudentService = inject(ActiveStudentService);
  private readonly studentService = inject(StudentService);

  student?: Student;
  activeStudent: Student | null = null;
  followingSubscriptionId: number | null = null;
  followerCount = 0;
  followingCount = 0;
  socialLoading = false;
  followSubmitting = false;
  loading = true;
  errorMessage = '';
  socialErrorMessage = '';

  ngOnInit(): void {
    this.activeStudentService.activeStudent$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((student) => {
        this.activeStudent = student;
        this.loadRelationships();
      });

    this.activeStudentService.ensureLoaded()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        error: () => {
          this.socialErrorMessage = 'Impossible de charger les profils pour les abonnements.';
          this.changeDetector.markForCheck();
        },
      });

    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!Number.isInteger(id) || id < 1) {
      this.errorMessage = 'Identifiant étudiant invalide.';
      this.loading = false;
      return;
    }

    this.studentService.getStudent(id).subscribe({
      next: (student) => {
        this.student = student;
        this.loading = false;
        this.loadRelationships();
        this.changeDetector.markForCheck();
      },
      error: () => {
        this.errorMessage = 'Ce profil étudiant est introuvable.';
        this.loading = false;
        this.changeDetector.markForCheck();
      },
    });
  }

  get initials(): string {
    if (!this.student) {
      return '';
    }
    return `${this.student.prenom.charAt(0)}${this.student.nom.charAt(0)}`.toLocaleUpperCase('fr-FR');
  }

  get photoUrl(): string | undefined {
    return this.student ? getStudentPhotoUrl(this.student.email, this.student.imageUrl) : undefined;
  }

  get isActiveProfile(): boolean {
    return !!this.student && this.activeStudent?.id === this.student.id;
  }

  loadRelationships(): void {
    if (!this.student) {
      return;
    }

    this.socialLoading = true;
    this.socialErrorMessage = '';
    const activeFollowing = this.activeStudent && !this.isActiveProfile
      ? this.abonnementService.getFollowing(this.activeStudent.id)
      : of([] as Abonnement[]);

    // Les trois lectures parallèles alimentent les compteurs et l’état du bouton Suivre.
    forkJoin({
      following: this.abonnementService.getFollowing(this.student.id),
      followers: this.abonnementService.getFollowers(this.student.id),
      activeFollowing,
    })
      .pipe(
        finalize(() => {
          this.socialLoading = false;
          this.changeDetector.markForCheck();
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: ({ following, followers, activeFollowing: activeSubscriptions }) => {
          this.followingCount = following.length;
          this.followerCount = followers.length;
          this.followingSubscriptionId = this.activeStudent && !this.isActiveProfile
            ? activeSubscriptions.find((item) => item.suivi.id === this.student?.id)?.id ?? null
            : null;
          this.changeDetector.markForCheck();
        },
        error: () => {
          this.socialErrorMessage = 'Impossible de charger les abonnements de ce profil.';
        },
      });
  }

  toggleFollow(): void {
    if (!this.student || !this.activeStudent || this.isActiveProfile || this.followSubmitting) {
      return;
    }

    // La présence d’un abonnement détermine si l’action crée ou supprime la relation.
    const subscriptionId = this.followingSubscriptionId;
    this.followSubmitting = true;
    this.socialErrorMessage = '';
    const request: Observable<Abonnement | null> = subscriptionId
      ? this.abonnementService.delete(subscriptionId).pipe(map((): Abonnement | null => null))
      : this.abonnementService.create(this.activeStudent.id, this.student.id);

    request
      .pipe(
        finalize(() => {
          this.followSubmitting = false;
          this.changeDetector.markForCheck();
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (subscription) => {
          this.followingSubscriptionId = subscriptionId ? null : subscription?.id ?? null;
          this.followerCount += subscriptionId ? -1 : 1;
          this.changeDetector.markForCheck();
        },
        error: (error: unknown) => {
          this.socialErrorMessage = formatApiError(error, 'Impossible de mettre à jour cet abonnement.');
          this.changeDetector.markForCheck();
        },
      });
  }
}
