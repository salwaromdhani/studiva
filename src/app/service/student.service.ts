import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Student, StudentCreatePayload, StudentPayload } from '../model/student.model';

@Injectable({ providedIn: 'root' })
/** Adapte les opérations de lecture et d’écriture de profils aux routes de l’API étudiants. */
export class StudentService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = '/api/etudiants';

  getStudents(): Observable<Student[]> {
    return this.http.get<Student[]>(this.endpoint);
  }

  getStudent(id: number): Observable<Student> {
    return this.http.get<Student>(`${this.endpoint}/${id}`);
  }

  createStudent(student: StudentCreatePayload): Observable<Student> {
    return this.http.post<Student>(this.endpoint, student);
  }

  updateStudent(id: number, student: StudentPayload): Observable<Student> {
    return this.http.put<Student>(`${this.endpoint}/${id}`, student);
  }

  uploadProfileImage(file: File): Observable<{ imageUrl: string }> {
    // FormData laisse le navigateur encoder le fichier avec le type multipart attendu par l’API.
    const formData = new FormData();
    formData.append('image', file);
    return this.http.post<{ imageUrl: string }>(`${this.endpoint}/profile-image`, formData);
  }

  deleteStudent(id: number): Observable<void> {
    return this.http.delete<void>(`${this.endpoint}/${id}`);
  }
}
