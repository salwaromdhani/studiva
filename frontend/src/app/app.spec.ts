import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';

// Ces tests vérifient le shell partagé et la restauration du profil social actif.
describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes), provideHttpClient(), provideHttpClientTesting()],
    })
      .compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render the Studiva brand', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    TestBed.inject(HttpTestingController).expectOne('/api/etudiants').flush([]);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.brand')?.textContent).toContain('Studiva');
  });

  it('should show the persisted profile as selected with name initials', async () => {
    localStorage.setItem('studiva.activeStudentId', '1');
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    TestBed.inject(HttpTestingController).expectOne('/api/etudiants').flush([
      {
        id: 1,
        nom: 'Ben Salah',
        prenom: 'Amine',
        email: 'amine@example.test',
        dateInscription: '2026-12-05',
      },
    ]);
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect((compiled.querySelector('.active-profile-select') as HTMLSelectElement).value).toBe('1');
    expect(compiled.querySelector('.topbar-avatar')?.textContent?.trim()).toBe('AB');
    localStorage.removeItem('studiva.activeStudentId');
  });
});
