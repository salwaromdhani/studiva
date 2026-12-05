import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectorRef, Component, OnDestroy, OnInit, inject } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { map, of, switchMap } from 'rxjs';
import { AnneeEtude, ETABLISSEMENT, FILIERES, Filiere, NiveauEtude, anneesPourNiveau, filieresPourNiveau, isAnneeEtude, isFiliere, isNiveauEtude } from '../../../model/filieres';
import { StudentCreatePayload, StudentPayload } from '../../../model/student.model';
import { StudentService } from '../../../service/student.service';

/** Traduit les statuts API en erreurs compréhensibles sans exposer les détails internes. */
export function formatStudentSaveError(error: unknown): string {
  if (!(error instanceof HttpErrorResponse)) {
    return 'Une erreur inattendue a empêché l’enregistrement.';
  }

  if (error.status === 0) {
    return 'Impossible de joindre le serveur. Vérifiez que le backend est démarré, puis réessayez.';
  }

  if (error.status >= 500) {
    return `Le serveur a rencontré une erreur (HTTP ${error.status}). Réessayez plus tard.`;
  }

  const serverMessage = extractServerMessage(error.error);
  if (serverMessage) {
    return `Enregistrement refusé : ${serverMessage}`;
  }

  if (error.status === 400 || error.status === 422) {
    return `Le serveur a refusé les informations envoyées (HTTP ${error.status}). Vérifiez les champs et le format attendu.`;
  }
  if (error.status === 409) {
    return 'Un profil avec ces informations existe déjà (HTTP 409).';
  }
  if (error.status === 404) {
    return 'La ressource demandée est introuvable (HTTP 404). Vérifiez la configuration de l’API.';
  }

  return `L’enregistrement a échoué (HTTP ${error.status}).`;
}

function extractServerMessage(body: unknown): string | undefined {
  if (typeof body === 'string') {
    const message = body.trim();
    return message ? message.slice(0, 180) : undefined;
  }
  if (typeof body !== 'object' || body === null || !('message' in body)) {
    return undefined;
  }

  const message: unknown = Reflect.get(body, 'message');
  if (typeof message !== 'string' || !message.trim()) {
    return undefined;
  }
  return message.trim().slice(0, 180);
}

function httpImageUrlValidator(control: AbstractControl): ValidationErrors | null {
  // Accepte une URL HTTP(S) ou un chemin d’image déjà renvoyé par le téléversement du profil.
  const value = typeof control.value === 'string' ? control.value.trim() : '';
  if (!value) {
    return null;
  }

  if (/^\/uploads\/profiles\/[0-9a-f-]+\.(png|jpg)$/i.test(value)) {
    return null;
  }

  try {
    const url = new URL(value);
    return (url.protocol === 'http:' || url.protocol === 'https:') && url.hostname
      ? null
      : { pattern: true };
  } catch {
    return { pattern: true };
  }
}

@Component({
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  standalone: true,
  styleUrl: './student-form-page.scss',
  templateUrl: './student-form-page.html',
})
/** Gère l’inscription et la modification d’un profil avec validation des données académiques. */
export class StudentFormPage implements OnInit, OnDestroy {
  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly formBuilder = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly studentService = inject(StudentService);

  readonly form = this.formBuilder.nonNullable.group({
    prenom: ['', [Validators.required, Validators.maxLength(50)]],
    nom: ['', [Validators.required, Validators.maxLength(50)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(160)]],
    niveau: this.formBuilder.nonNullable.control<NiveauEtude | ''>('', Validators.required),
    annee: this.formBuilder.nonNullable.control<AnneeEtude | ''>('', Validators.required),
    filiere: this.formBuilder.nonNullable.control<Filiere | ''>('', Validators.required),
    classeGroupe: ['', Validators.maxLength(50)],
    imageUrl: ['', [
      Validators.maxLength(2048),
      httpImageUrlValidator,
    ]],
    motDePasse: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(100)]],
  });

  readonly etablissement = ETABLISSEMENT;
  readonly programmes = FILIERES;
  private loadedImageUrl: string | null = null;
  selectedProfileImage: File | null = null;
  private selectedProfileImageUrl: string | null = null;
  isEditing = false;
  showForm = true;
  studentId = 0;
  loading = false;
  submitting = false;
  errorMessage = '';
  profileImageError = '';

  ngOnInit(): void {
    // La présence d’un identifiant route le formulaire en édition et rend le mot de passe facultatif.
    const rawId = this.route.snapshot.paramMap.get('id');
    if (rawId === null) {
      return;
    }

    this.studentId = Number(rawId);
    if (!Number.isInteger(this.studentId) || this.studentId < 1) {
      this.errorMessage = 'Identifiant étudiant invalide.';
      this.showForm = false;
      return;
    }

    this.isEditing = true;
    this.form.controls.motDePasse.clearValidators();
    this.form.controls.motDePasse.updateValueAndValidity({ emitEvent: false });
    this.loading = true;
    this.studentService.getStudent(this.studentId).subscribe({
      next: (student) => {
        this.form.patchValue({
          prenom: student.prenom,
          nom: student.nom,
          email: student.email,
          niveau: student.niveau ?? '',
          annee: student.annee ?? '',
          filiere: student.filiere ?? '',
          classeGroupe: student.classeGroupe ?? '',
          imageUrl: student.imageUrl ?? '',
          motDePasse: '',
        });
        this.loadedImageUrl = student.imageUrl ?? null;
        this.loading = false;
        this.changeDetector.markForCheck();
      },
      error: () => {
        this.errorMessage = 'Impossible de charger ce profil étudiant.';
        this.loading = false;
        this.showForm = false;
        this.changeDetector.markForCheck();
      },
    });
  }

  save(): void {
    if (this.form.invalid || this.submitting || this.loading) {
      this.form.markAllAsTouched();
      return;
    }

    const { prenom, nom, email, niveau, annee, filiere, classeGroupe, imageUrl, motDePasse } = this.form.getRawValue();
    if (
      !isNiveauEtude(niveau)
      || !isAnneeEtude(annee)
      || !isFiliere(filiere)
      || !anneesPourNiveau(niveau).includes(annee)
      || !filieresPourNiveau(niveau).includes(filiere)
    ) {
      this.errorMessage = 'Vérifiez le niveau, l’année universitaire et la filière sélectionnés.';
      this.form.markAllAsTouched();
      return;
    }

    this.submitting = true;
    this.errorMessage = '';
    // L’image est d’abord téléversée; son URL sert ensuite à créer ou mettre à jour le profil.
    const imageRequest = this.selectedProfileImage
      ? this.studentService.uploadProfileImage(this.selectedProfileImage).pipe(
          map((result) => result.imageUrl),
        )
      : of(imageUrl.trim());

    imageRequest.pipe(
      switchMap((savedImageUrl) => {
        const student: StudentPayload = {
          prenom,
          nom,
          email,
          imageUrl: savedImageUrl,
          niveau,
          annee,
          filiere,
          classeGroupe: classeGroupe.trim(),
        };
        return this.isEditing
          ? this.studentService.updateStudent(this.studentId, student)
          : this.studentService.createStudent({
              ...student,
              motDePasse,
            } satisfies StudentCreatePayload);
      }),
    ).subscribe({
      next: (savedStudent) => {
        this.router.navigate(['/etudiants', savedStudent.id]);
      },
      error: (error: unknown) => {
        this.errorMessage = formatStudentSaveError(error);
        this.submitting = false;
        this.changeDetector.markForCheck();
      },
    });
  }

  onNiveauChange(): void {
    // Les choix dépendants sont effacés s’ils ne correspondent plus au nouveau niveau.
    const niveau = this.form.controls.niveau.value;
    const annee = this.form.controls.annee.value;
    if (annee && !anneesPourNiveau(niveau).includes(annee)) {
      this.form.controls.annee.setValue('');
    }
    const filiere = this.form.controls.filiere.value;
    if (filiere && !filieresPourNiveau(niveau).includes(filiere)) {
      this.form.controls.filiere.setValue('');
    }
  }

  get anneesDisponibles(): readonly AnneeEtude[] {
    return anneesPourNiveau(this.form.controls.niveau.value);
  }

  get filieresDisponibles(): readonly Filiere[] {
    return filieresPourNiveau(this.form.controls.niveau.value);
  }

  clearProfileImage(): void {
    this.revokeSelectedImagePreview();
    this.selectedProfileImage = null;
    this.profileImageError = '';
    this.form.controls.imageUrl.setValue('');
    this.form.controls.imageUrl.markAsDirty();
  }

  onProfileImageUrlChange(): void {
    this.revokeSelectedImagePreview();
    this.selectedProfileImage = null;
    this.profileImageError = '';
  }

  selectProfileImage(event: Event): void {
    const input = event.target;
    if (!(input instanceof HTMLInputElement)) {
      return;
    }

    const file = input.files?.[0];
    input.value = '';
    if (!file) {
      return;
    }

    // Seules les photos JPEG/PNG de 5 Mo maximum sont prévisualisées et envoyées.
    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      this.profileImageError = 'Choisissez une image au format JPG ou PNG.';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      this.profileImageError = 'La photo ne peut pas dépasser 5 Mo.';
      return;
    }

    this.revokeSelectedImagePreview();
    this.selectedProfileImage = file;
    this.selectedProfileImageUrl = URL.createObjectURL(file);
    this.profileImageError = '';
    this.form.controls.imageUrl.setValue('');
    this.form.controls.imageUrl.markAsDirty();
  }

  get profileImagePreview(): string | null {
    if (this.selectedProfileImageUrl) {
      return this.selectedProfileImageUrl;
    }

    const imageUrl = this.form.controls.imageUrl.value.trim();
    if (imageUrl && this.form.controls.imageUrl.valid) {
      return imageUrl;
    }

    return this.form.controls.imageUrl.dirty || imageUrl ? null : this.loadedImageUrl;
  }

  ngOnDestroy(): void {
    this.revokeSelectedImagePreview();
  }

  private revokeSelectedImagePreview(): void {
    // Libère l’URL temporaire créée pour l’aperçu afin d’éviter de conserver le fichier en mémoire.
    if (this.selectedProfileImageUrl) {
      URL.revokeObjectURL(this.selectedProfileImageUrl);
      this.selectedProfileImageUrl = null;
    }
  }
}
