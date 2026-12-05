import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  MessageCreatePayload,
  MessageUpdatePayload,
  PrivateMessage,
} from '../model/message.model';

@Injectable({ providedIn: 'root' })
/** Encapsule les routes de l’API utilisées pour les conversations et leurs messages. */
export class MessageService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = '/api/messages';

  getAll(): Observable<PrivateMessage[]> {
    return this.http.get<PrivateMessage[]>(this.endpoint);
  }

  getConversation(otherStudentId: number): Observable<PrivateMessage[]> {
    return this.http.get<PrivateMessage[]>(`${this.endpoint}/conversation/${otherStudentId}`);
  }

  create(payload: MessageCreatePayload): Observable<PrivateMessage> {
    return this.http.post<PrivateMessage>(this.endpoint, payload);
  }

  update(id: number, payload: MessageUpdatePayload): Observable<PrivateMessage> {
    return this.http.put<PrivateMessage>(`${this.endpoint}/${id}`, payload);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.endpoint}/${id}`);
  }
}
