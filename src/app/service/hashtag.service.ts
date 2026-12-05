import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Hashtag, HashtagPayload } from '../model/hashtag.model';

@Injectable({ providedIn: 'root' })
/** Fournit l’accès API aux mots-clés qui classent les publications du campus. */
export class HashtagService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = '/api/hashtags';

  getAll(): Observable<Hashtag[]> {
    return this.http.get<Hashtag[]>(this.endpoint);
  }

  getById(id: number): Observable<Hashtag> {
    return this.http.get<Hashtag>(`${this.endpoint}/${id}`);
  }

  create(payload: HashtagPayload): Observable<Hashtag> {
    return this.http.post<Hashtag>(this.endpoint, payload);
  }

  update(id: number, payload: HashtagPayload): Observable<Hashtag> {
    return this.http.put<Hashtag>(`${this.endpoint}/${id}`, payload);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.endpoint}/${id}`);
  }
}
