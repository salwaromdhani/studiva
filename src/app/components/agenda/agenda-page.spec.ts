import { TestBed } from '@angular/core/testing';
import { AgendaPage } from './agenda-page';

// Vérifie le calendrier initial et le cycle complet d’un événement stocké localement.
describe('AgendaPage', () => {
  beforeEach(() => {
    localStorage.removeItem('studiva.agenda.events.v1');
  });

  it('shows both semesters and all requested kinds of campus dates', async () => {
    await TestBed.configureTestingModule({
      imports: [AgendaPage],
    }).compileComponents();

    const fixture = TestBed.createComponent(AgendaPage);
    fixture.detectChanges();

    const page = fixture.nativeElement as HTMLElement;
    expect(page.querySelectorAll('.semester-card')).toHaveLength(2);
    expect(page.querySelectorAll('.event-card')).toHaveLength(10);
    expect(page.textContent).toContain('Vacances d’hiver');
    expect(page.textContent).toContain('Examens du premier semestre');
    expect(page.textContent).toContain('Examens du deuxième semestre');
    expect(page.textContent).toContain('Workshop');
    expect(page.querySelector('.sample-notice')).toBeTruthy();
  });

  it('creates, automatically assigns, edits, deletes, and persists an event', async () => {
    await TestBed.configureTestingModule({
      imports: [AgendaPage],
    }).compileComponents();

    const fixture = TestBed.createComponent(AgendaPage);
    fixture.detectChanges();
    const agenda = fixture.componentInstance;

    agenda.addEvent('01');
    agenda.eventDraft.title = 'Rencontre des associations';
    agenda.eventDraft.startDate = '2027-03-04';
    agenda.eventDraft.startTime = '10:00';
    agenda.eventDraft.endTime = '11:00';
    agenda.onStartDateChange('2027-03-04');
    agenda.saveEvent();

    expect(agenda.semesters[0].events).toHaveLength(5);
    expect(agenda.semesters[1].events).toHaveLength(6);
    expect(agenda.events.find((event) => event.title === 'Rencontre des associations')?.semesterNumber)
      .toBe('02');
    expect(JSON.parse(localStorage.getItem('studiva.agenda.events.v1') ?? '[]'))
      .toHaveLength(11);

    fixture.destroy();
    const reloadedFixture = TestBed.createComponent(AgendaPage);
    reloadedFixture.detectChanges();
    const reloadedAgenda = reloadedFixture.componentInstance;
    const createdEvent = reloadedAgenda.events.find((event) => event.title === 'Rencontre des associations');
    if (!createdEvent) {
      throw new Error('The saved event should be available after reloading the agenda.');
    }
    expect(reloadedAgenda.timeLabel(createdEvent)).toBe('10:00 — 11:00');

    reloadedAgenda.editEvent(createdEvent);
    reloadedAgenda.eventDraft.title = 'Rencontre des clubs';
    reloadedAgenda.saveEvent();
    expect(reloadedAgenda.events.find((event) => event.id === createdEvent.id)?.title)
      .toBe('Rencontre des clubs');

    const updatedEvent = reloadedAgenda.events.find((event) => event.id === createdEvent.id);
    if (!updatedEvent) {
      throw new Error('The edited event should remain in the agenda.');
    }

    const originalConfirm = window.confirm;
    window.confirm = () => true;
    try {
      reloadedAgenda.deleteEvent(updatedEvent);
    } finally {
      window.confirm = originalConfirm;
    }

    expect(reloadedAgenda.events.some((event) => event.id === createdEvent.id)).toBe(false);
    expect(JSON.parse(localStorage.getItem('studiva.agenda.events.v1') ?? '[]'))
      .toHaveLength(10);
    reloadedFixture.destroy();
  });
});
