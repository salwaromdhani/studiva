import { CommonModule, DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectorRef, Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize, forkJoin } from 'rxjs';
import { AuthStudent, PrivateMessage } from '../../model/message.model';
import { Student } from '../../model/student.model';
import { AuthService } from '../../service/auth.service';
import { MessageService } from '../../service/message.service';
import { StudentService } from '../../service/student.service';
import { formatApiError } from '../../shared/api-error-message';

@Component({
  imports: [CommonModule, DatePipe, FormsModule, RouterLink],
  standalone: true,
  styleUrl: './message-page.scss',
  templateUrl: './message-page.html',
})
/** Gère l’authentification de la messagerie et le cycle de vie des conversations privées. */
export class MessagePage implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly messageService = inject(MessageService);
  private readonly studentService = inject(StudentService);

  readonly commonEmojis = ['😊', '😂', '😍', '😎', '😮', '😢', '❤️', '👍', '👏', '🎉', '✨', '📚'];
  currentStudent: AuthStudent | null = null;
  students: Student[] = [];
  allMessages: PrivateMessage[] = [];
  conversationMessages: PrivateMessage[] = [];
  activeConversationId: number | null = null;
  draftContent = '';
  editDraft = '';
  editingMessageId: number | null = null;
  email = '';
  password = '';
  conversationSearchQuery = '';
  authReady = false;
  loading = false;
  loadingConversation = false;
  submitting = false;
  errorMessage = '';
  successMessage = '';
  private conversationRequestId = 0;

  ngOnInit(): void {
    // La session serveur est vérifiée avant d’afficher la connexion ou de charger les échanges.
    this.authService.getSession()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (student) => {
          this.currentStudent = student;
          this.authReady = true;
          if (student) {
            this.loadDirectory();
          }
          this.changeDetector.markForCheck();
        },
        error: (error: unknown) => {
          this.authService.currentStudent = null;
          this.authReady = true;
          if (!(error instanceof HttpErrorResponse) || error.status !== 401) {
            this.errorMessage = formatApiError(error, 'Impossible de vérifier la session.');
          }
          this.changeDetector.markForCheck();
        },
      });
  }

  get contacts(): Student[] {
    return this.students.filter((student) => student.id !== this.currentStudent?.id);
  }

  get filteredConversations(): Array<{ student: Student; lastMessage: PrivateMessage }> {
    const query = this.conversationSearchQuery.trim().toLocaleLowerCase('fr-FR');
    return this.conversations.filter(({ student, lastMessage }) => {
      if (!query) {
        return true;
      }

      const profileMatches = [
        student.prenom,
        student.nom,
        student.email,
        student.niveau,
        student.annee,
        student.filiere,
        student.classeGroupe,
      ].filter(Boolean).join(' ').toLocaleLowerCase('fr-FR').includes(query);
      return profileMatches
      || lastMessage.contenu.toLocaleLowerCase('fr-FR').includes(query)
      || this.allMessages.some((message) =>
        (message.expediteur.id === student.id || message.destinataire.id === student.id)
        && message.contenu.toLocaleLowerCase('fr-FR').includes(query),
      );
    });
  }

  get activeContact(): Student | undefined {
    return this.students.find((student) => student.id === this.activeConversationId);
  }

  get conversations(): Array<{ student: Student; lastMessage: PrivateMessage }> {
    if (!this.currentStudent) {
      return [];
    }

    // Regroupe les messages par interlocuteur et conserve le dernier pour l’aperçu de chaque fil.
    const latestByStudent = new Map<number, PrivateMessage>();
    for (const message of this.allMessages) {
      const peerId = message.expediteur.id === this.currentStudent.id
        ? message.destinataire.id
        : message.expediteur.id;
      latestByStudent.set(peerId, message);
    }

    return Array.from(latestByStudent.entries())
      .map(([studentId, lastMessage]) => ({
        student: this.students.find((student) => student.id === studentId),
        lastMessage,
      }))
      .filter((item): item is { student: Student; lastMessage: PrivateMessage } => !!item.student)
      .sort((left, right) =>
        new Date(right.lastMessage.dateEnvoi).getTime() - new Date(left.lastMessage.dateEnvoi).getTime(),
      );
  }

  login(): void {
    if (this.submitting || !this.email.trim() || !this.password) {
      this.errorMessage = 'Saisissez votre adresse e-mail et votre mot de passe.';
      return;
    }

    this.submitting = true;
    this.errorMessage = '';
    this.authService.login(this.email.trim(), this.password)
      .pipe(
        finalize(() => {
          this.submitting = false;
          this.changeDetector.markForCheck();
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (student) => {
          this.currentStudent = student;
          this.password = '';
          this.successMessage = `Bienvenue, ${student.prenom}.`;
          this.loadDirectory();
        },
        error: (error: unknown) => {
          this.errorMessage = formatApiError(error, 'Connexion impossible.');
          this.changeDetector.markForCheck();
        },
      });
  }

  logout(): void {
    if (this.submitting) {
      return;
    }
    this.submitting = true;
    this.authService.logout()
      .pipe(
        finalize(() => {
          this.submitting = false;
          this.changeDetector.markForCheck();
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          this.clearSessionView();
          this.successMessage = 'Vous êtes déconnecté.';
        },
        error: (error: unknown) => {
          this.errorMessage = formatApiError(error, 'Impossible de fermer la session.');
        },
      });
  }

  loadDirectory(): void {
    this.loading = true;
    this.errorMessage = '';
    // Le carnet de contacts et les messages existants définissent ensemble les conversations.
    forkJoin({
      students: this.studentService.getStudents(),
      messages: this.messageService.getAll(),
    })
      .pipe(
        finalize(() => {
          this.loading = false;
          this.changeDetector.markForCheck();
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: ({ students, messages }) => {
          this.students = students;
          this.allMessages = messages;
          const firstConversation = this.conversations[0]?.student.id;
          this.activeConversationId = firstConversation ?? this.contacts[0]?.id ?? null;
          this.loadConversationMessages();
        },
        error: (error: unknown) => {
          this.errorMessage = formatApiError(error, 'Impossible de charger les messages.');
        },
      });
  }

  selectConversation(studentId: number | string | null): void {
    const id = Number(studentId);
    if (!Number.isInteger(id) || id < 1 || id === this.currentStudent?.id) {
      this.activeConversationId = null;
      this.conversationSearchQuery = '';
      this.conversationMessages = [];
      return;
    }
    this.activeConversationId = id;
    this.editingMessageId = null;
    this.loadConversationMessages();
  }

  loadConversationMessages(): void {
    if (this.activeConversationId === null) {
      this.conversationRequestId += 1;
      this.loadingConversation = false;
      this.conversationMessages = [];
      return;
    }

    // Le numéro de requête empêche une réponse tardive d’écraser la conversation la plus récente.
    const requestId = ++this.conversationRequestId;
    this.loadingConversation = true;
    this.messageService.getConversation(this.activeConversationId)
      .pipe(
        finalize(() => {
          if (requestId === this.conversationRequestId) {
            this.loadingConversation = false;
            this.changeDetector.markForCheck();
          }
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (messages) => {
          if (requestId === this.conversationRequestId) {
            this.conversationMessages = messages;
          }
        },
        error: (error: unknown) => {
          if (requestId === this.conversationRequestId) {
            this.errorMessage = formatApiError(error, 'Impossible de charger cette conversation.');
          }
        },
      });
  }

  sendMessage(): void {
    // Un envoi exige une session, un destinataire et un texte non vide.
    const contenu = this.draftContent.trim();
    if (!this.currentStudent || this.activeConversationId === null) {
      this.errorMessage = 'Choisissez un destinataire avant d’envoyer un message.';
      return;
    }
    if (!contenu) {
      this.errorMessage = 'Écrivez un message avant de l’envoyer.';
      return;
    }
    if (this.submitting) {
      return;
    }

    this.submitting = true;
    this.errorMessage = '';
    this.successMessage = '';
    this.messageService.create({
      destinataireId: this.activeConversationId,
      contenu,
    })
      .pipe(
        finalize(() => {
          this.submitting = false;
          this.changeDetector.markForCheck();
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (message) => {
          this.allMessages = [...this.allMessages, message];
          this.conversationMessages = [...this.conversationMessages, message];
          this.draftContent = '';
          this.successMessage = 'Message envoyé.';
          this.changeDetector.markForCheck();
        },
        error: (error: unknown) => {
          this.errorMessage = formatApiError(error, 'Impossible d’envoyer le message.');
        },
      });
  }

  startEdit(message: PrivateMessage): void {
    // Seuls les messages émis par le profil connecté peuvent être modifiés ou supprimés.
    if (!this.isOwnMessage(message)) {
      return;
    }
    this.editingMessageId = message.id;
    this.editDraft = message.contenu;
  }

  cancelEdit(): void {
    this.editingMessageId = null;
    this.editDraft = '';
  }

  saveEdit(message: PrivateMessage): void {
    const contenu = this.editDraft.trim();
    if (!contenu) {
      this.errorMessage = 'Le message ne peut pas être vide.';
      return;
    }

    this.messageService.update(message.id, { contenu })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.replaceMessage(updated);
          this.cancelEdit();
          this.successMessage = 'Message modifié.';
          this.errorMessage = '';
          this.changeDetector.markForCheck();
        },
        error: (error: unknown) => {
          this.errorMessage = formatApiError(error, 'Impossible de modifier le message.');
          this.changeDetector.markForCheck();
        },
      });
  }

  deleteMessage(message: PrivateMessage): void {
    if (!this.isOwnMessage(message) || !window.confirm('Supprimer ce message ?')) {
      return;
    }

    this.messageService.delete(message.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.allMessages = this.allMessages.filter((item) => item.id !== message.id);
          this.conversationMessages = this.conversationMessages.filter((item) => item.id !== message.id);
          this.successMessage = 'Message supprimé.';
          this.changeDetector.markForCheck();
        },
        error: (error: unknown) => {
          this.errorMessage = formatApiError(error, 'Impossible de supprimer le message.');
          this.changeDetector.markForCheck();
        },
      });
  }

  isOwnMessage(message: PrivateMessage): boolean {
    return message.expediteur.id === this.currentStudent?.id;
  }

  appendEmoji(emoji: string, editing = false): void {
    if (editing) {
      this.editDraft += emoji;
    } else {
      this.draftContent += emoji;
    }
  }

  private replaceMessage(updated: PrivateMessage): void {
    this.allMessages = this.allMessages.map((message) =>
      message.id === updated.id ? updated : message,
    );
    this.conversationMessages = this.conversationMessages.map((message) =>
      message.id === updated.id ? updated : message,
    );
  }

  private clearSessionView(): void {
    this.conversationRequestId += 1;
    this.currentStudent = null;
    this.students = [];
    this.allMessages = [];
    this.conversationMessages = [];
    this.activeConversationId = null;
    this.editingMessageId = null;
    this.errorMessage = '';
  }
}
