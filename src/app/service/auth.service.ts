import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { AuthStudent } from '../model/message.model';

@Injectable({ providedIn: 'root' })
/** Centralise la connexion, la reprise de session et la déconnexion via l’API. */
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = '/api/auth';

  currentStudent: AuthStudent | null = null;

  login(email: string, motDePasse: string): Observable<AuthStudent> {
    return this.http.post<AuthStudent>(`${this.endpoint}/login`, { email, motDePasse })
      .pipe(tap((student) => {
        this.currentStudent = student;
      }));
  }

  getSession(): Observable<AuthStudent | null> {
    // L’API décide si une session existe; le résultat alimente l’état utilisé par la messagerie.
    return this.http.get<AuthStudent | null>(`${this.endpoint}/me`)
      .pipe(tap((student) => {
        this.currentStudent = student;
      }));
  }

  logout(): Observable<void> {
    return this.http.post<void>(`${this.endpoint}/logout`, null)
      .pipe(tap(() => {
        this.currentStudent = null;
      }));
  }
}
