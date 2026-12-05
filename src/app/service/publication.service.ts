import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Publication, PublicationPayload } from '../model/publication.model';

@Injectable({ providedIn: 'root' })
/** Fournit les requêtes de fil, de publication et d’association des hashtags. */
export class PublicationService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = '/api/publications';

  getAll(): Observable<Publication[]> {
    return this.http.get<Publication[]>(this.endpoint);
  }

  getFeed(): Observable<Publication[]> {
    return this.http.get<Publication[]>(`${this.endpoint}/fil-actualite`);
  }

  getById(id: number): Observable<Publication> {
    return this.http.get<Publication>(`${this.endpoint}/${id}`);
  }

  getByStudent(studentId: number): Observable<Publication[]> {
    return this.http.get<Publication[]>(`${this.endpoint}/etudiant/${studentId}`);
  }

  create(payload: PublicationPayload, authorId: number): Observable<Publication> {
    return this.http.post<Publication>(this.endpoint, payload, {
      params: { auteurId: authorId },
    });
  }

  createWithVideo(
    payload: PublicationPayload,
    authorId: number,
    video: File,
  ): Observable<Publication> {
    // Le texte JSON et le fichier vidéo voyagent ensemble en multipart/form-data.
    const formData = new FormData();
    formData.append(
      'publication',
      new Blob([JSON.stringify(payload)], { type: 'application/json' }),
    );
    formData.append('video', video);
    return this.http.post<Publication>(`${this.endpoint}/avec-video`, formData, {
      params: { auteurId: authorId },
    });
  }

  update(id: number, payload: PublicationPayload): Observable<Publication> {
    return this.http.put<Publication>(`${this.endpoint}/${id}`, payload);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.endpoint}/${id}`);
  }

  addHashtag(publicationId: number, hashtagId: number): Observable<Publication> {
    return this.http.post<Publication>(
      `${this.endpoint}/${publicationId}/hashtags/${hashtagId}`,
      null,
    );
  }

  removeHashtag(publicationId: number, hashtagId: number): Observable<void> {
    return this.http.delete<void>(
      `${this.endpoint}/${publicationId}/hashtags/${hashtagId}`,
    );
  }
}
