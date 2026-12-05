import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { StudentCard } from './student-card';

// Vérifie le rendu de la photo, le repli sur les initiales et la suppression explicite d’un portrait.
describe('StudentCard', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StudentCard],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('shows the supplied portrait for a known student', () => {
    const fixture = TestBed.createComponent(StudentCard);
    fixture.componentRef.setInput('student', {
      id: 2,
      nom: 'Trabelsi',
      prenom: 'Yasmine',
      email: 'Yasmine@studiva.tn',
      dateInscription: '2026-11-08',
    });
    fixture.detectChanges();

    const portrait = fixture.nativeElement.querySelector('img.avatar') as HTMLImageElement;
    expect(portrait.getAttribute('src')).toBe('/assets/student-yasmine.png');
    expect(portrait.alt).toBe('Photo de profil de Yasmine Trabelsi');
  });

  it('keeps initials for a student without a supplied portrait', () => {
    const fixture = TestBed.createComponent(StudentCard);
    fixture.componentRef.setInput('student', {
      id: 99,
      nom: 'Étudiant',
      prenom: 'Nouveau',
      email: 'nouveau@example.tn',
      dateInscription: '2026-11-08',
    });
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('img.avatar')).toBeNull();
    expect(fixture.nativeElement.querySelector('span.avatar')?.textContent.trim()).toBe('NÉ');
  });

  it('uses the saved profile image and supports explicitly removing a default portrait', () => {
    const fixture = TestBed.createComponent(StudentCard);
    fixture.componentRef.setInput('student', {
      id: 2,
      nom: 'Trabelsi',
      prenom: 'Yasmine',
      email: 'Yasmine@studiva.tn',
      dateInscription: '2026-11-08',
      imageUrl: 'https://cdn.example.tn/yasmine.jpg',
    });
    fixture.detectChanges();

    expect((fixture.nativeElement.querySelector('img.avatar') as HTMLImageElement).src)
      .toBe('https://cdn.example.tn/yasmine.jpg');

    fixture.componentRef.setInput('student', {
      id: 2,
      nom: 'Trabelsi',
      prenom: 'Yasmine',
      email: 'Yasmine@studiva.tn',
      dateInscription: '2026-11-08',
      imageUrl: '',
    });
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('img.avatar')).toBeNull();
    expect(fixture.nativeElement.querySelector('span.avatar')?.textContent.trim()).toBe('YT');
  });
});
