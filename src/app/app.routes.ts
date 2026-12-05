import { Routes } from '@angular/router';

// Chaque écran est chargé à la demande pour ne télécharger son code qu’à l’ouverture.
export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'etudiants' },
  {
    path: 'etudiants',
    loadComponent: () =>
      import('./components/students/student-list/student-list-page').then(
        (module) => module.StudentListPage,
      ),
  },
  {
    path: 'agenda',
    loadComponent: () =>
      import('./components/agenda/agenda-page').then((module) => module.AgendaPage),
  },
  {
    path: 'fil-actualite',
    loadComponent: () =>
      import('./components/social/feed-page').then((module) => module.FeedPage),
  },
  {
    path: 'messages',
    loadComponent: () =>
      import('./components/social/message-page').then((module) => module.MessagePage),
  },
  {
    path: 'etudiants/nouveau',
    loadComponent: () =>
      import('./components/students/student-form/student-form-page').then(
        (module) => module.StudentFormPage,
      ),
  },
  {
    path: 'etudiants/:id/modifier',
    loadComponent: () =>
      import('./components/students/student-form/student-form-page').then(
        (module) => module.StudentFormPage,
      ),
  },
  {
    path: 'etudiants/:id',
    loadComponent: () =>
      import('./components/students/student-detail/student-detail-page').then(
        (module) => module.StudentDetailPage,
      ),
  },
  { path: '**', redirectTo: 'etudiants' },
];
