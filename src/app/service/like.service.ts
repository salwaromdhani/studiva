import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Like, ReactionType } from '../model/like.model';

@Injectable({ providedIn: 'root' })
/** Gère les réactions aux publications, dont la création, le changement et le retrait. */
export class LikeService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = '/api/likes';

  getAll(): Observable<Like[]> {
    return this.http.get<Like[]>(this.endpoint);
  }

  getById(id: number): Observable<Like> {
    return this.http.get<Like>(`${this.endpoint}/${id}`);
  }

  getCount(publicationId: number): Observable<number> {
    return this.http.get<number>(`${this.endpoint}/publication/${publicationId}/count`);
  }

  create(
    studentId: number,
    publicationId: number,
    reactionType: ReactionType = 'HEART',
  ): Observable<Like> {
    return this.http.post<Like>(this.endpoint, null, {
      params: { etudiantId: studentId, publicationId, reactionType },
    });
  }

  updateReaction(id: number, reactionType: ReactionType): Observable<Like> {
    return this.http.put<Like>(`${this.endpoint}/${id}/reaction`, null, {
      params: { reactionType },
    });
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.endpoint}/${id}`);
  }
}
