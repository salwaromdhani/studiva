import { Routes } from '@angular/router';

// Chaque écran est chargé à la demande pour ne télécharger son code qu’à l’ouverture.
export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'etudiants' },
  {
    path: 'etudiants',
    loadComponent: () =>
      import('./components/student-list/student-list').then(
        (module) => module.StudentListPage,
      ),
  },
  {
    path: 'agenda',
    loadComponent: () =>
      import('./components/agenda-page/agenda-page').then((module) => module.AgendaPage),
  },
  {
    path: 'fil-actualite',
    loadComponent: () =>
      import('./components/feed-page/feed-page').then((module) => module.FeedPage),
  },
  {
    path: 'messages',
    loadComponent: () =>
      import('./components/message-page/message-page').then((module) => module.MessagePage),
  },
  {
    path: 'etudiants/nouveau',
    loadComponent: () =>
      import('./components/student-form/student-form').then(
        (module) => module.StudentFormPage,
      ),
  },
  {
    path: 'etudiants/:id/modifier',
    loadComponent: () =>
      import('./components/student-form/student-form').then(
        (module) => module.StudentFormPage,
      ),
  },
  {
    path: 'etudiants/:id',
    loadComponent: () =>
      import('./components/student-detail/student-detail').then(
        (module) => module.StudentDetailPage,
      ),
  },
  { path: '**', redirectTo: 'etudiants' },
];
