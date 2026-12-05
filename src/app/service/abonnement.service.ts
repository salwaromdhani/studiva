import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Abonnement } from '../model/abonnement.model';

@Injectable({ providedIn: 'root' })
/** Regroupe les requêtes qui décrivent les abonnés et les profils suivis. */
export class AbonnementService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = '/api/abonnements';

  getAll(): Observable<Abonnement[]> {
    return this.http.get<Abonnement[]>(this.endpoint);
  }

  getById(id: number): Observable<Abonnement> {
    return this.http.get<Abonnement>(`${this.endpoint}/${id}`);
  }

  getFollowing(studentId: number): Observable<Abonnement[]> {
    return this.http.get<Abonnement[]>(`${this.endpoint}/etudiant/${studentId}/suivis`);
  }

  getFollowers(studentId: number): Observable<Abonnement[]> {
    return this.http.get<Abonnement[]>(`${this.endpoint}/etudiant/${studentId}/abonnes`);
  }

  create(followerId: number, followedId: number): Observable<Abonnement> {
    return this.http.post<Abonnement>(this.endpoint, null, {
      params: { abonneId: followerId, suiviId: followedId },
    });
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.endpoint}/${id}`);
  }
}
