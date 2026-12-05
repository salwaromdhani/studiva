import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Commentaire, CommentairePayload } from '../model/commentaire.model';

@Injectable({ providedIn: 'root' })
/** Encapsule la lecture, la création et la modération des commentaires de publication. */
export class CommentaireService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = '/api/commentaires';

  getAll(): Observable<Commentaire[]> {
    return this.http.get<Commentaire[]>(this.endpoint);
  }

  getById(id: number): Observable<Commentaire> {
    return this.http.get<Commentaire>(`${this.endpoint}/${id}`);
  }

  getByPublication(publicationId: number): Observable<Commentaire[]> {
    return this.http.get<Commentaire[]>(`${this.endpoint}/publication/${publicationId}`);
  }

  create(
    payload: CommentairePayload,
    authorId: number,
    publicationId: number,
  ): Observable<Commentaire> {
    return this.http.post<Commentaire>(this.endpoint, payload, {
      params: { auteurId: authorId, publicationId },
    });
  }

  update(id: number, payload: CommentairePayload): Observable<Commentaire> {
    return this.http.put<Commentaire>(`${this.endpoint}/${id}`, payload);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.endpoint}/${id}`);
  }
}
