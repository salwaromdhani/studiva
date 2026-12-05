import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';

type SemesterNumber = '01' | '02';

interface CampusEvent {
  id: number;
  semesterNumber: SemesterNumber;
  type: string;
  startDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
  title: string;
  description: string;
  image: string;
  imageAlt: string;
}

interface SemesterSchedule {
  number: SemesterNumber;
  title: string;
  period: string;
  events: CampusEvent[];
}

interface EventDraft {
  type: string;
  startDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
  title: string;
  description: string;
  semesterNumber: SemesterNumber;
}

const STORAGE_KEY = 'studiva.agenda.events.v1';
const SCHOOL_YEAR_START = '2026-09-01';
const SCHOOL_YEAR_END = '2027-06-30';
const SECOND_SEMESTER_START = '2027-02-01';

/** Gère le calendrier du campus et ses opérations CRUD enregistrées dans le navigateur. */
@Component({
  imports: [CommonModule, FormsModule],
  standalone: true,
  styleUrl: './agenda-page.scss',
  templateUrl: './agenda-page.html',
})
export class AgendaPage implements OnInit {
  readonly schoolYear = '2026 – 2027';
  readonly eventTypes = ['Cours', 'Examens', 'Séminaire', 'Événement', 'Workshop', 'Autre'];
  readonly semestersMetadata: Omit<SemesterSchedule, 'events'>[] = [
    {
      number: '01',
      title: 'Premier semestre',
      period: 'Septembre 2026 — Février 2027',
    },
    {
      number: '02',
      title: 'Deuxième semestre',
      period: 'Février — Juin 2027',
    },
  ];

  readonly annualDates = [
    { label: 'Rentrée scolaire', date: '14 septembre 2026', kind: 'Rentrée', tone: 'violet' },
    { label: 'Vacances d’hiver', date: '21 déc. 2026 — 3 janv. 2027', kind: 'Pause', tone: 'blue' },
    { label: 'Vacances de printemps', date: '22 — 28 mars 2027', kind: 'Pause', tone: 'peach' },
  ];

  events: CampusEvent[] = [];
  eventDraft: EventDraft = this.emptyDraft('01', '2026-09-14');
  editingEventId: number | null = null;
  isEventFormOpen = false;
  storageReady = false;
  errorMessage = '';
  successMessage = '';
  formError = '';

  private readonly seedEvents: CampusEvent[] = [
    {
      id: 1,
      semesterNumber: '01',
      type: 'Cours',
      startDate: '2026-09-14',
      endDate: '2027-01-22',
      startTime: '',
      endTime: '',
      title: 'Période des cours',
      description: 'Début des cours à la rentrée, puis enseignements du premier semestre.',
      image: '/assets/classroom.png',
      imageAlt: 'Une enseignante donne un cours à des étudiants',
    },
    {
      id: 2,
      semesterNumber: '01',
      type: 'Examens',
      startDate: '2027-01-25',
      endDate: '2027-02-06',
      startTime: '',
      endTime: '',
      title: 'Examens du premier semestre',
      description: 'Période prévisionnelle des examens et évaluations de fin de semestre.',
      image: '/assets/exam-room.png',
      imageAlt: 'Des étudiants passent un examen dans une salle de classe',
    },
    {
      id: 3,
      semesterNumber: '01',
      type: 'Séminaire',
      startDate: '2026-12-09',
      endDate: '',
      startTime: '',
      endTime: '',
      title: 'Réussir son parcours étudiant',
      description: 'Échanges et conseils pratiques pour organiser son année universitaire.',
      image: '/assets/seminar-speaker.png',
      imageAlt: 'Un intervenant s’adresse aux étudiants dans un amphithéâtre',
    },
    {
      id: 4,
      semesterNumber: '01',
      type: 'Événement',
      startDate: '2026-09-18',
      endDate: '',
      startTime: '',
      endTime: '',
      title: 'Rencontre de rentrée Studiva',
      description: 'Un moment de bienvenue pour découvrir les associations et rencontrer le campus.',
      image: '/assets/student-community.png',
      imageAlt: 'Des étudiants réunis devant leur établissement',
    },
    {
      id: 5,
      semesterNumber: '01',
      type: 'Workshop',
      startDate: '2026-12-12',
      endDate: '',
      startTime: '',
      endTime: '',
      title: 'CV et préparation aux stages',
      description: 'Atelier pratique pour valoriser ses compétences et préparer ses candidatures.',
      image: '/assets/workshop-room.png',
      imageAlt: 'Un petit groupe participe à un atelier en salle',
    },
    {
      id: 6,
      semesterNumber: '02',
      type: 'Cours',
      startDate: '2027-02-15',
      endDate: '2027-05-28',
      startTime: '',
      endTime: '',
      title: 'Période des cours',
      description: 'Reprise des enseignements après la pause intersemestrielle.',
      image: '/assets/classroom.png',
      imageAlt: 'Une enseignante donne un cours à des étudiants',
    },
    {
      id: 7,
      semesterNumber: '02',
      type: 'Examens',
      startDate: '2027-06-01',
      endDate: '2027-06-12',
      startTime: '',
      endTime: '',
      title: 'Examens du deuxième semestre',
      description: 'Période prévisionnelle des examens et évaluations de fin d’année.',
      image: '/assets/exam-room.png',
      imageAlt: 'Des étudiants passent un examen dans une salle de classe',
    },
    {
      id: 8,
      semesterNumber: '02',
      type: 'Séminaire',
      startDate: '2027-03-18',
      endDate: '',
      startTime: '',
      endTime: '',
      title: 'Construire son projet professionnel',
      description: 'Rencontre avec des intervenants autour des parcours et métiers de demain.',
      image: '/assets/seminar-audience.png',
      imageAlt: 'Les étudiants assistent à un échange dans un amphithéâtre',
    },
    {
      id: 9,
      semesterNumber: '02',
      type: 'Événement',
      startDate: '2027-04-10',
      endDate: '',
      startTime: '',
      endTime: '',
      title: 'Forum campus et associations',
      description: 'Une journée pour découvrir les initiatives et projets de la communauté.',
      image: '/assets/campus-day.png',
      imageAlt: 'Bâtiments et espaces extérieurs d’un campus universitaire',
    },
    {
      id: 10,
      semesterNumber: '02',
      type: 'Workshop',
      startDate: '2027-05-04',
      endDate: '',
      startTime: '',
      endTime: '',
      title: 'Prise de parole et pitch',
      description: 'Un atelier de pratique pour présenter une idée avec confiance et clarté.',
      image: '/assets/workshop-room.png',
      imageAlt: 'Un petit groupe participe à un atelier en salle',
    },
  ];

  get semesters(): SemesterSchedule[] {
    return this.semestersMetadata.map((semester) => ({
      ...semester,
      events: this.events
        .filter((event) => event.semesterNumber === semester.number)
        .sort((left, right) => left.startDate.localeCompare(right.startDate)),
    }));
  }

  ngOnInit(): void {
    this.loadEvents();
  }

  addEvent(semesterNumber: SemesterNumber): void {
    const defaultDate = semesterNumber === '01' ? '2026-09-14' : '2027-02-15';
    this.editingEventId = null;
    this.eventDraft = this.emptyDraft(semesterNumber, defaultDate);
    this.formError = '';
    this.successMessage = '';
    this.isEventFormOpen = true;
  }

  editEvent(event: CampusEvent): void {
    this.editingEventId = event.id;
    this.eventDraft = {
      type: event.type,
      startDate: event.startDate,
      endDate: event.endDate,
      startTime: event.startTime,
      endTime: event.endTime,
      title: event.title,
      description: event.description,
      semesterNumber: event.semesterNumber,
    };
    this.formError = '';
    this.successMessage = '';
    this.isEventFormOpen = true;
  }

  onStartDateChange(date: string): void {
    if (date) {
      this.eventDraft.semesterNumber = this.semesterForDate(date);
    }
  }

  saveEvent(): void {
    const validationError = this.validateDraft();
    if (validationError) {
      this.formError = validationError;
      return;
    }

    // Le semestre vient de la date, même si le formulaire a été ouvert depuis l’autre colonne.
    const semesterNumber = this.semesterForDate(this.eventDraft.startDate);
    const existing = this.events.find((event) => event.id === this.editingEventId);
    const event: CampusEvent = {
      id: existing?.id ?? this.nextEventId(),
      semesterNumber,
      type: this.eventDraft.type,
      startDate: this.eventDraft.startDate,
      endDate: this.eventDraft.endDate,
      startTime: this.eventDraft.startTime,
      endTime: this.eventDraft.endTime,
      title: this.eventDraft.title.trim(),
      description: this.eventDraft.description.trim(),
      image: existing?.image ?? '/assets/campus-day.png',
      imageAlt: existing?.imageAlt ?? 'Un événement de la vie étudiante sur le campus',
    };

    const nextEvents = existing
      ? this.events.map((current) => current.id === existing.id ? event : current)
      : [...this.events, event];

    if (this.persistEvents(nextEvents)) {
      this.isEventFormOpen = false;
      this.formError = '';
      this.successMessage = existing
        ? 'L’événement a été modifié.'
        : 'L’événement a été ajouté.';
    }
  }

  deleteEvent(event: CampusEvent): void {
    if (!window.confirm(`Supprimer « ${event.title} » ?`)) {
      return;
    }

    if (this.persistEvents(this.events.filter((current) => current.id !== event.id))) {
      this.successMessage = 'L’événement a été supprimé.';
    }
  }

  cancelEventForm(): void {
    this.isEventFormOpen = false;
    this.formError = '';
  }

  dateLabel(event: CampusEvent): string {
    const start = this.formatDate(event.startDate);
    const end = event.endDate && event.endDate !== event.startDate
      ? ` — ${this.formatDate(event.endDate)}`
      : '';
    return `${start}${end}`;
  }

  timeLabel(event: CampusEvent): string {
    if (!event.startTime) {
      return '';
    }
    return event.endTime
      ? `${event.startTime} — ${event.endTime}`
      : `À ${event.startTime}`;
  }

  semesterTitle(number: SemesterNumber): string {
    return this.semestersMetadata.find((semester) => semester.number === number)?.title ?? '';
  }

  private loadEvents(): void {
    // Au premier lancement, le calendrier de démonstration est copié dans le stockage local.
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === null) {
        this.events = this.seedEvents.map((event) => ({ ...event }));
        this.persistEvents(this.events);
        return;
      }

      const parsed: unknown = JSON.parse(saved);
      if (!Array.isArray(parsed) || !parsed.every((event) => this.isCampusEvent(event))) {
        throw new Error('Le calendrier enregistré est invalide.');
      }

      this.events = parsed;
      this.storageReady = true;
    } catch {
      this.storageReady = false;
      this.errorMessage = 'Impossible de charger le calendrier enregistré. Vérifiez le stockage local de votre navigateur.';
      this.events = this.seedEvents.map((event) => ({ ...event }));
    }
  }

  private persistEvents(events: CampusEvent[]): boolean {
    // L’état affiché n’est remplacé qu’après une sauvegarde réussie.
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(events));
      this.events = events;
      this.storageReady = true;
      this.errorMessage = '';
      return true;
    } catch {
      this.storageReady = false;
      this.errorMessage = 'Impossible d’enregistrer les changements dans ce navigateur.';
      return false;
    }
  }

  private isCampusEvent(value: unknown): value is CampusEvent {
    if (typeof value !== 'object' || value === null) {
      return false;
    }

    const event = value as Record<string, unknown>;
    return typeof event['id'] === 'number'
      && (event['semesterNumber'] === '01' || event['semesterNumber'] === '02')
      && typeof event['type'] === 'string'
      && typeof event['startDate'] === 'string'
      && typeof event['endDate'] === 'string'
      && typeof event['startTime'] === 'string'
      && typeof event['endTime'] === 'string'
      && typeof event['title'] === 'string'
      && typeof event['description'] === 'string'
      && typeof event['image'] === 'string'
      && typeof event['imageAlt'] === 'string';
  }

  private validateDraft(): string {
    if (!this.eventDraft.title.trim()) {
      return 'Saisissez le nom de l’événement.';
    }
    if (!this.eventDraft.startDate) {
      return 'Choisissez une date de début.';
    }
    if (this.eventDraft.startDate < SCHOOL_YEAR_START || this.eventDraft.startDate > SCHOOL_YEAR_END) {
      return 'Choisissez une date comprise dans l’année universitaire 2026–2027.';
    }
    if (this.eventDraft.endDate && this.eventDraft.endDate < this.eventDraft.startDate) {
      return 'La date de fin doit être égale ou postérieure à la date de début.';
    }
    if (this.eventDraft.endDate && this.eventDraft.endDate > SCHOOL_YEAR_END) {
      return 'La date de fin doit rester dans l’année universitaire 2026–2027.';
    }
    if (Boolean(this.eventDraft.startTime) !== Boolean(this.eventDraft.endTime)) {
      return 'Renseignez les deux heures ou laissez-les vides.';
    }
    if (
      this.eventDraft.endDate === this.eventDraft.startDate
      && this.eventDraft.startTime
      && this.eventDraft.endTime <= this.eventDraft.startTime
    ) {
      return 'L’heure de fin doit être postérieure à l’heure de début.';
    }
    return '';
  }

  private semesterForDate(date: string): SemesterNumber {
    // Les dates ISO se comparent dans l’ordre chronologique pour appliquer la coupure semestrielle.
    return date >= SECOND_SEMESTER_START ? '02' : '01';
  }

  private formatDate(value: string): string {
    const [year, month, day] = value.split('-').map(Number);
    return new Intl.DateTimeFormat('fr-FR', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(new Date(year, month - 1, day, 12));
  }

  private nextEventId(): number {
    return Math.max(0, ...this.events.map((event) => event.id)) + 1;
  }

  private emptyDraft(semesterNumber: SemesterNumber, startDate: string): EventDraft {
    return {
      type: 'Événement',
      startDate,
      endDate: '',
      startTime: '',
      endTime: '',
      title: '',
      description: '',
      semesterNumber,
    };
  }
}
