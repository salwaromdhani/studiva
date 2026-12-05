import { CommonModule, DatePipe } from '@angular/common';
import { ChangeDetectorRef, Component, DestroyRef, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, concatMap, finalize, forkJoin, from, map, of, tap, toArray } from 'rxjs';
import { AbonnementService } from '../../service/abonnement.service';
import { ActiveStudentService } from '../../service/active-student.service';
import { CommentaireService } from '../../service/commentaire.service';
import { HashtagService } from '../../service/hashtag.service';
import { LikeService } from '../../service/like.service';
import { PublicationService } from '../../service/publication.service';
import { Abonnement } from '../../model/abonnement.model';
import { Commentaire } from '../../model/commentaire.model';
import { Hashtag } from '../../model/hashtag.model';
import { Like, ReactionType } from '../../model/like.model';
import { Publication } from '../../model/publication.model';
import { Student } from '../../model/student.model';
import { formatApiError } from '../../shared/api-error-message';
import { getStudentPhotoUrl } from '../../shared/student-photo';
import { AnneeEtude, FILIERES, NiveauEtude, anneesPourNiveau, filieresPourNiveau } from '../../model/filieres';

@Component({
  imports: [CommonModule, DatePipe, FormsModule, RouterLink],
  standalone: true,
  styleUrl: './feed-page.scss',
  templateUrl: './feed-page.html',
})
/** Orchestre le fil : chargement, filtres, publications, réactions, commentaires et hashtags. */
export class FeedPage implements OnInit {
  readonly reactionOptions: ReadonlyArray<{
    type: ReactionType;
    emoji: string;
    label: string;
  }> = [
    { type: 'HEART', emoji: '❤️', label: "J’aime" },
    { type: 'SMILE', emoji: '😊', label: 'Sourire' },
    { type: 'SAD', emoji: '😢', label: 'Triste' },
    { type: 'AGREE', emoji: '👍', label: "D’accord" },
  ];

  private readonly activeStudentService = inject(ActiveStudentService);
  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly commentaireService = inject(CommentaireService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly hashtagService = inject(HashtagService);
  private readonly likeService = inject(LikeService);
  private readonly publicationService = inject(PublicationService);

  currentStudent: Student | null = null;
  publications: Publication[] = [];
  comments: Commentaire[] = [];
  feedSearchQuery = '';
  academicLevelFilter: NiveauEtude | '' = '';
  academicYearFilter: AnneeEtude | '' = '';
  academicFiliereFilter = '';
  readonly academicLevels = FILIERES;
  readonly allAcademicYears: readonly AnneeEtude[] = ['L1', 'L2', 'L3', 'M1', 'M2'];
  readonly allAcademicFilieres = FILIERES.flatMap((programme) => [...programme.specialites]);

  readonly commonEmojis = ['😊', '😂', '😍', '😎', '😮', '😢', '❤️', '👍', '👏', '🎉', '✨', '📚'];
  likes: Like[] = [];
  hashtags: Hashtag[] = [];
  selectedHashtagIds: number[] = [];
  draftContent = '';
  draftImageUrl = '';
  selectedVideo: File | null = null;
  videoPreviewUrl = '';
  videoErrorMessage = '';
  newHashtagName = '';
  editingPublicationId: number | null = null;
  publicationEditDraft = '';
  publicationImageEditDraft = '';
  publicationVideoEditDraft = '';
  publicationEditHashtagIds: number[] = [];
  editingCommentId: number | null = null;
  commentEditDraft = '';
  commentEditImageDraft = '';
  editingHashtagId: number | null = null;
  hashtagEditDraft = '';
  commentDrafts: Record<number, string> = {};
  commentImageDrafts: Record<number, string> = {};
  loading = true;
  profileLoading = true;
  submittingPublication = false;
  submittingHashtag = false;
  errorMessage = '';
  successMessage = '';
  readonly pendingPublicationIds = new Set<number>();
  readonly pendingCommentIds = new Set<number>();

  ngOnInit(): void {
    // Le profil actif est observé avant de charger les données qui dépendent de son identité.
    this.destroyRef.onDestroy(() => this.releaseVideoPreview());
    this.activeStudentService.activeStudent$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((student) => {
        this.currentStudent = student;
        this.changeDetector.markForCheck();
      });

    this.activeStudentService.ensureLoaded()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.profileLoading = false;
          this.loadFeed();
        },
        error: (error: unknown) => {
          this.errorMessage = formatApiError(
            error,
            'Impossible de charger les profils étudiants.',
          );
          this.profileLoading = false;
          this.loading = false;
          this.changeDetector.markForCheck();
        },
      });
  }

  loadFeed(): void {
    this.loading = true;
    this.errorMessage = '';
    // Les publications et leurs données associées sont chargées ensemble pour garder le fil cohérent.
    forkJoin({
      publications: this.publicationService.getFeed(),
      comments: this.commentaireService.getAll(),
      likes: this.likeService.getAll(),
      hashtags: this.hashtagService.getAll(),
    })
      .pipe(
        finalize(() => {
          this.loading = false;
          this.changeDetector.markForCheck();
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: ({ publications, comments, likes, hashtags }) => {
          this.publications = publications;
          this.comments = comments;
          this.likes = likes;
          this.hashtags = hashtags;
          this.changeDetector.markForCheck();
        },
        error: (error: unknown) => {
          this.errorMessage = formatApiError(error, 'Impossible de charger le fil d’actualité.');
        },
      });
  }

  commentsFor(publicationId: number): Commentaire[] {
    return this.comments.filter((comment) =>
      comment.publication.id === publicationId
      && this.matchesAcademicFilters(comment.auteur)
      && this.matchesCommentSearch(comment),
    );
  }

  get filteredPublications(): Publication[] {
    // Une correspondance dans l’auteur, le texte, les hashtags ou les commentaires conserve le post.
    return this.publications.filter((publication) => {
      if (!this.matchesAcademicFilters(publication.auteur)) {
        return false;
      }

      const query = this.normalizedFeedQuery;
      if (!query) {
        return true;
      }

      return this.profileSearchText(publication.auteur).includes(query)
        || `${publication.contenu} ${publication.hashtags.map((hashtag) => hashtag.nom).join(' ')}`
          .toLocaleLowerCase('fr-FR').includes(query)
        || this.commentsFor(publication.id).length > 0;
    });
  }

  get featuredStudents(): Student[] {
    // La rangée mobile relie à de vrais profils existants, sans simuler une fonctionnalité de stories.
    const activeId = this.currentStudent?.id;
    const students = this.activeStudentService.students.filter((student) => student.id !== activeId);
    return [...(this.currentStudent ? [this.currentStudent] : []), ...students].slice(0, 7);
  }

  get academicYearsAvailable(): readonly AnneeEtude[] {
    return this.academicLevelFilter
      ? anneesPourNiveau(this.academicLevelFilter)
      : this.allAcademicYears;
  }

  get academicFilieresAvailable(): readonly string[] {
    return this.academicLevelFilter
      ? filieresPourNiveau(this.academicLevelFilter)
      : this.allAcademicFilieres;
  }

  onAcademicLevelChange(): void {
    if (this.academicYearFilter && !this.academicYearsAvailable.includes(this.academicYearFilter)) {
      this.academicYearFilter = '';
    }
    if (this.academicFiliereFilter && !this.academicFilieresAvailable.includes(this.academicFiliereFilter)) {
      this.academicFiliereFilter = '';
    }
  }

  likeFor(publicationId: number): Like | undefined {
    if (!this.currentStudent) {
      return undefined;
    }

    return this.likes.find((like) =>
      like.publication.id === publicationId && like.etudiant.id === this.currentStudent?.id,
    );
  }

  reactionFor(publicationId: number): ReactionType | null {
    const like = this.likeFor(publicationId);
    return like ? like.reactionType ?? 'HEART' : null;
  }

  photoUrl(student: Student): string | undefined {
    return getStudentPhotoUrl(student.email, student.imageUrl);
  }

  private get normalizedFeedQuery(): string {
    return this.feedSearchQuery.trim().toLocaleLowerCase('fr-FR');
  }

  private matchesAcademicFilters(student: Student): boolean {
    return (!this.academicLevelFilter || student.niveau === this.academicLevelFilter)
      && (!this.academicYearFilter || student.annee === this.academicYearFilter)
      && (!this.academicFiliereFilter || student.filiere === this.academicFiliereFilter);
  }

  private matchesCommentSearch(comment: Commentaire): boolean {
    const query = this.normalizedFeedQuery;
    return !query
      || this.profileSearchText(comment.auteur).includes(query)
      || comment.contenu.toLocaleLowerCase('fr-FR').includes(query);
  }

  private profileSearchText(student: Student): string {
    return [
      student.prenom,
      student.nom,
      student.email,
      student.etablissement,
      student.niveau,
      student.annee,
      student.filiere,
      student.classeGroupe,
    ].filter(Boolean).join(' ').toLocaleLowerCase('fr-FR');
  }

  isHttpImageUrl(value: string): boolean {
    return this.normalizeImageUrl(value) !== undefined && !!value.trim();
  }

  selectVideo(event: Event): void {
    const input = event.currentTarget;
    if (!(input instanceof HTMLInputElement)) {
      return;
    }

    const video = input.files?.[0];
    input.value = '';
    this.videoErrorMessage = '';
    if (!video) {
      return;
    }

    // Le format et la taille sont vérifiés avant de créer l’aperçu local de la vidéo.
    const extension = video.name.split('.').pop()?.toLocaleLowerCase();
    if (!['video/mp4', 'video/webm'].includes(video.type)
        && extension !== 'mp4' && extension !== 'webm') {
      this.videoErrorMessage = 'Choisissez une vidéo au format MP4 ou WebM.';
      return;
    }
    if (video.size > 50 * 1024 * 1024) {
      this.videoErrorMessage = 'La vidéo ne peut pas dépasser 50 Mo.';
      return;
    }

    this.releaseVideoPreview();
    this.selectedVideo = video;
    this.videoPreviewUrl = URL.createObjectURL(video);
  }

  clearSelectedVideo(): void {
    this.selectedVideo = null;
    this.videoErrorMessage = '';
    this.releaseVideoPreview();
  }

  reactionsFor(publicationId: number, reactionType: ReactionType): number {
    return this.likes.filter((like) =>
      like.publication.id === publicationId
      && (like.reactionType ?? 'HEART') === reactionType,
    ).length;
  }

  isAuthor(student: Student): boolean {
    return this.currentStudent?.id === student.id;
  }

  toggleHashtag(hashtagId: number): void {
    this.selectedHashtagIds = this.selectedHashtagIds.includes(hashtagId)
      ? this.selectedHashtagIds.filter((id) => id !== hashtagId)
      : [...this.selectedHashtagIds, hashtagId];
  }

  togglePublicationHashtag(hashtagId: number): void {
    this.publicationEditHashtagIds = this.publicationEditHashtagIds.includes(hashtagId)
      ? this.publicationEditHashtagIds.filter((id) => id !== hashtagId)
      : [...this.publicationEditHashtagIds, hashtagId];
  }

  createHashtag(): void {
    if (this.submittingHashtag) {
      return;
    }

    // Normalise le préfixe puis réutilise un hashtag existant au lieu de créer un doublon.
    const rawName = this.newHashtagName.trim().replace(/^#+/, '');
    const name = `#${rawName}`;
    if (!rawName || !/^[\p{L}0-9_]+$/u.test(rawName) || name.length > 50) {
      this.errorMessage = 'Un hashtag doit contenir uniquement des lettres, chiffres ou tirets bas (50 caractères maximum).';
      return;
    }

    const existing = this.hashtags.find((hashtag) =>
      hashtag.nom.toLocaleLowerCase('fr-FR') === name.toLocaleLowerCase('fr-FR'),
    );
    if (existing) {
      this.toggleHashtag(existing.id);
      this.newHashtagName = '';
      this.errorMessage = '';
      return;
    }

    this.submittingHashtag = true;
    this.errorMessage = '';
    this.hashtagService.create({ nom: name })
      .pipe(
        finalize(() => {
          this.submittingHashtag = false;
          this.changeDetector.markForCheck();
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (hashtag) => {
          this.hashtags = [...this.hashtags, hashtag];
          this.selectedHashtagIds = [...this.selectedHashtagIds, hashtag.id];
          this.newHashtagName = '';
          this.successMessage = 'Hashtag créé et sélectionné.';
          this.changeDetector.markForCheck();
        },
        error: (error: unknown) => {
          this.errorMessage = formatApiError(error, 'Impossible de créer ce hashtag.');
        },
      });
  }

  deleteHashtag(hashtag: Hashtag): void {
    if (!window.confirm(`Supprimer le hashtag ${hashtag.nom} ? Il sera retiré des publications.`)) {
      return;
    }

    this.hashtagService.delete(hashtag.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.hashtags = this.hashtags.filter((item) => item.id !== hashtag.id);
          this.selectedHashtagIds = this.selectedHashtagIds.filter((id) => id !== hashtag.id);
          this.publications = this.publications.map((publication) => ({
            ...publication,
            hashtags: publication.hashtags.filter((item) => item.id !== hashtag.id),
          }));
          this.successMessage = 'Hashtag supprimé.';
          this.changeDetector.markForCheck();
        },
        error: (error: unknown) => {
          this.errorMessage = formatApiError(error, 'Impossible de supprimer ce hashtag.');
          this.changeDetector.markForCheck();
        },
      });
  }

  startEditHashtag(hashtag: Hashtag): void {
    this.editingHashtagId = hashtag.id;
    this.hashtagEditDraft = hashtag.nom;
  }

  cancelEditHashtag(): void {
    this.editingHashtagId = null;
    this.hashtagEditDraft = '';
  }

  saveHashtag(hashtag: Hashtag): void {
    const rawName = this.hashtagEditDraft.trim().replace(/^#+/, '');
    const nom = `#${rawName}`;
    if (!rawName || !/^[\p{L}0-9_]+$/u.test(rawName) || nom.length > 50) {
      this.errorMessage = 'Un hashtag doit contenir uniquement des lettres, chiffres ou tirets bas (50 caractères maximum).';
      return;
    }

    const duplicate = this.hashtags.some((item) =>
      item.id !== hashtag.id
      && item.nom.toLocaleLowerCase('fr-FR') === nom.toLocaleLowerCase('fr-FR'),
    );
    if (duplicate) {
      this.errorMessage = 'Ce hashtag existe déjà.';
      return;
    }

    this.hashtagService.update(hashtag.id, { nom })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.hashtags = this.hashtags.map((item) => item.id === updated.id ? updated : item);
          this.publications = this.publications.map((publication) => ({
            ...publication,
            hashtags: publication.hashtags.map((item) => item.id === updated.id ? updated : item),
          }));
          this.cancelEditHashtag();
          this.successMessage = 'Hashtag modifié.';
          this.changeDetector.markForCheck();
        },
        error: (error: unknown) => {
          this.errorMessage = formatApiError(error, 'Impossible de modifier ce hashtag.');
          this.changeDetector.markForCheck();
        },
      });
  }

  createPublication(): void {
    if (!this.currentStudent) {
      this.errorMessage = 'Choisissez un profil actif avant de publier.';
      return;
    }
    if (this.submittingPublication) {
      return;
    }
    if (!this.draftContent.trim()) {
      this.errorMessage = 'Saisissez un texte avant de publier.';
      return;
    }

    // Valide les médias avant l’envoi, puis associe les hashtags seulement après la création du post.
    const imageUrl = this.normalizeImageUrl(this.draftImageUrl);
    if (imageUrl === undefined) {
      this.errorMessage = 'L’image doit utiliser une adresse http:// ou https:// valide.';
      return;
    }

    this.submittingPublication = true;
    this.errorMessage = '';
    this.successMessage = '';
    let createdPublicationId: number | null = null;
    const payload = {
      contenu: this.draftContent.trim(),
      imageUrl,
    };
    const authorId = this.currentStudent.id;
    const createRequest = this.selectedVideo
      ? this.publicationService.createWithVideo(payload, authorId, this.selectedVideo)
      : this.publicationService.create(payload, authorId);

    createRequest
      .pipe(
        tap((publication) => {
          createdPublicationId = publication.id;
        }),
        concatMap((publication) => {
          if (!this.selectedHashtagIds.length) {
            return of(publication);
          }
          return from(this.selectedHashtagIds)
            .pipe(
              concatMap((hashtagId) =>
                this.publicationService.addHashtag(publication.id, hashtagId),
              ),
              toArray(),
              map(() => publication),
            );
        }),
        finalize(() => {
          this.submittingPublication = false;
          this.changeDetector.markForCheck();
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          this.draftContent = '';
          this.draftImageUrl = '';
          this.clearSelectedVideo();
          this.selectedHashtagIds = [];
          this.successMessage = 'Publication ajoutée au fil.';
          this.loadFeed();
        },
        error: (error: unknown) => {
          this.errorMessage = createdPublicationId
            ? `La publication ${createdPublicationId} a été créée, mais l’association des hashtags a échoué.`
            : formatApiError(error, 'Impossible de créer la publication.');
          if (createdPublicationId) {
            this.loadFeed();
          }
        },
      });
  }

  toggleReaction(publication: Publication, reactionType: ReactionType): void {
    if (!this.currentStudent || this.pendingPublicationIds.has(publication.id)) {
      return;
    }

    // Un clic ajoute la réaction, la retire si elle est identique, ou change son type.
    const existingLike = this.likeFor(publication.id);
    this.pendingPublicationIds.add(publication.id);
    let request: Observable<Like | null>;
    if (!existingLike) {
      request = this.likeService.create(this.currentStudent.id, publication.id, reactionType);
    } else if (this.reactionFor(publication.id) === reactionType) {
      request = this.likeService.delete(existingLike.id).pipe(map((): Like | null => null));
    } else {
      request = this.likeService.updateReaction(existingLike.id, reactionType);
    }

    request
      .pipe(
        finalize(() => {
          this.pendingPublicationIds.delete(publication.id);
          this.changeDetector.markForCheck();
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (like) => {
          this.likes = existingLike
            ? like
              ? this.likes.map((item) => item.id === existingLike.id ? like : item)
              : this.likes.filter((item) => item.id !== existingLike.id)
            : like ? [...this.likes, like] : this.likes;
          this.changeDetector.markForCheck();
        },
        error: (error: unknown) => {
          this.errorMessage = formatApiError(error, 'Impossible de mettre à jour la réaction.');
        },
      });
  }

  createComment(publication: Publication): void {
    if (!this.currentStudent) {
      this.errorMessage = 'Choisissez un profil actif avant de commenter.';
      return;
    }

    // Chaque commentaire conserve son brouillon séparé et valide aussi l’image facultative.
    const contenu = (this.commentDrafts[publication.id] ?? '').trim();
    if (!contenu) {
      this.errorMessage = 'Saisissez un commentaire avant de l’envoyer.';
      return;
    }
    if (this.pendingCommentIds.has(publication.id)) {
      return;
    }

    const imageUrl = this.normalizeImageUrl(this.commentImageDrafts[publication.id] ?? '');
    if (imageUrl === undefined) {
      this.errorMessage = 'L’image du commentaire doit utiliser une URL HTTP(S) valide de 255 caractères maximum.';
      return;
    }

    this.pendingCommentIds.add(publication.id);
    this.errorMessage = '';
    this.successMessage = '';
    this.commentaireService.create(
      { contenu, imageUrl },
      this.currentStudent.id,
      publication.id,
    )
      .pipe(
        finalize(() => {
          this.pendingCommentIds.delete(publication.id);
          this.changeDetector.markForCheck();
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (comment) => {
          this.comments = [...this.comments, comment];
          this.commentDrafts[publication.id] = '';
          this.commentImageDrafts[publication.id] = '';
          this.successMessage = 'Commentaire envoyé.';
          this.changeDetector.markForCheck();
        },
        error: (error: unknown) => {
          this.errorMessage = formatApiError(error, 'Impossible d’ajouter le commentaire.');
        },
      });
  }

  startEditPublication(publication: Publication): void {
    this.editingPublicationId = publication.id;
    this.publicationEditDraft = publication.contenu;
    this.publicationImageEditDraft = publication.imageUrl ?? '';
    this.publicationVideoEditDraft = publication.videoUrl ?? '';
    this.publicationEditHashtagIds = publication.hashtags.map((hashtag) => hashtag.id);
  }

  cancelEditPublication(): void {
    this.editingPublicationId = null;
    this.publicationEditDraft = '';
    this.publicationImageEditDraft = '';
    this.publicationVideoEditDraft = '';
    this.publicationEditHashtagIds = [];
  }

  savePublication(publication: Publication): void {
    const contenu = this.publicationEditDraft.trim();
    if (!contenu) {
      this.errorMessage = 'Le contenu de la publication est obligatoire.';
      return;
    }

    const imageUrl = this.normalizeImageUrl(this.publicationImageEditDraft);
    if (imageUrl === undefined) {
      this.errorMessage = 'L’image doit utiliser une adresse http:// ou https:// valide.';
      return;
    }

    // Enregistre le contenu, puis applique uniquement les associations de hashtags qui ont changé.
    const selectedHashtagIds = [...this.publicationEditHashtagIds];
    const selectedHashtags = selectedHashtagIds
      .map((id) => this.hashtags.find((hashtag) => hashtag.id === id))
      .filter((hashtag): hashtag is Hashtag => hashtag !== undefined);
    const hashtagChanges = [
      ...selectedHashtagIds
        .filter((id) => !publication.hashtags.some((hashtag) => hashtag.id === id))
        .map((id) => this.publicationService.addHashtag(publication.id, id)),
      ...publication.hashtags
        .filter((hashtag) => !selectedHashtagIds.includes(hashtag.id))
        .map((hashtag) => this.publicationService.removeHashtag(publication.id, hashtag.id)),
    ];

    this.publicationService.update(publication.id, {
      contenu,
      imageUrl,
      videoUrl: this.publicationVideoEditDraft.trim() || null,
    })
      .pipe(
        concatMap((updated) => hashtagChanges.length
          ? from(hashtagChanges).pipe(
            concatMap((change) => change),
            toArray(),
            map(() => updated),
          )
          : of(updated)),
      )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.publications = this.publications.map((item) =>
            item.id === updated.id ? { ...updated, hashtags: selectedHashtags } : item,
          );
          this.cancelEditPublication();
          this.successMessage = 'Publication modifiée.';
          this.changeDetector.markForCheck();
        },
        error: (error: unknown) => {
          const message = formatApiError(error, 'Impossible de modifier la publication.');
          this.loadFeed();
          this.errorMessage = message;
          this.changeDetector.markForCheck();
        },
      });
  }

  deletePublication(publication: Publication): void {
    if (!window.confirm('Supprimer cette publication et ses interactions ?')) {
      return;
    }

    this.publicationService.delete(publication.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.publications = this.publications.filter((item) => item.id !== publication.id);
          this.comments = this.comments.filter((item) => item.publication.id !== publication.id);
          this.likes = this.likes.filter((item) => item.publication.id !== publication.id);
          this.successMessage = 'Publication supprimée.';
          this.changeDetector.markForCheck();
        },
        error: (error: unknown) => {
          this.errorMessage = formatApiError(error, 'Impossible de supprimer la publication.');
          this.changeDetector.markForCheck();
        },
      });
  }

  startEditComment(comment: Commentaire): void {
    this.editingCommentId = comment.id;
    this.commentEditDraft = comment.contenu;
    this.commentEditImageDraft = comment.imageUrl ?? '';
  }

  cancelEditComment(): void {
    this.editingCommentId = null;
    this.commentEditDraft = '';
    this.commentEditImageDraft = '';
  }

  saveComment(comment: Commentaire): void {
    const contenu = this.commentEditDraft.trim();
    if (!contenu) {
      this.errorMessage = 'Le commentaire est obligatoire.';
      return;
    }

    const imageUrl = this.normalizeImageUrl(this.commentEditImageDraft);
    if (imageUrl === undefined) {
      this.errorMessage = 'L’image du commentaire doit utiliser une URL HTTP(S) valide de 255 caractères maximum.';
      return;
    }

    this.commentaireService.update(comment.id, { contenu, imageUrl: imageUrl ?? '' })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.comments = this.comments.map((item) => item.id === updated.id ? updated : item);
          this.cancelEditComment();
          this.successMessage = 'Commentaire modifié.';
          this.changeDetector.markForCheck();
        },
        error: (error: unknown) => {
          this.errorMessage = formatApiError(error, 'Impossible de modifier le commentaire.');
          this.changeDetector.markForCheck();
        },
      });
  }

  deleteComment(comment: Commentaire): void {
    if (!window.confirm('Supprimer ce commentaire ?')) {
      return;
    }

    this.commentaireService.delete(comment.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.comments = this.comments.filter((item) => item.id !== comment.id);
          this.successMessage = 'Commentaire supprimé.';
          this.changeDetector.markForCheck();
        },
        error: (error: unknown) => {
          this.errorMessage = formatApiError(error, 'Impossible de supprimer le commentaire.');
          this.changeDetector.markForCheck();
        },
      });
  }

  appendEmoji(
    target: 'publication' | 'publication-edit' | 'comment' | 'comment-edit',
    emoji: string,
    publicationId?: number,
  ): void {
    // La cible détermine quel brouillon reçoit l’emoji sélectionné.
    switch (target) {
      case 'publication':
        this.draftContent += emoji;
        break;
      case 'publication-edit':
        this.publicationEditDraft += emoji;
        break;
      case 'comment':
        if (publicationId !== undefined) {
          this.commentDrafts[publicationId] = (this.commentDrafts[publicationId] ?? '') + emoji;
        }
        break;
      case 'comment-edit':
        this.commentEditDraft += emoji;
        break;
    }
  }

  private normalizeImageUrl(value: string): string | null | undefined {
    const imageUrl = value.trim();
    if (!imageUrl) {
      return null;
    }
    if (imageUrl.length > 255) {
      return undefined;
    }

    try {
      const parsed = new URL(imageUrl);
      return parsed.protocol === 'http:' || parsed.protocol === 'https:'
        ? imageUrl
        : undefined;
    } catch {
      return undefined;
    }
  }

  private releaseVideoPreview(): void {
    if (this.videoPreviewUrl) {
      URL.revokeObjectURL(this.videoPreviewUrl);
      this.videoPreviewUrl = '';
    }
  }
}

