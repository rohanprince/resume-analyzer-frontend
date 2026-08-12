import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface ResumeResponse {
  id: number;
  file_name: string;
  file_size: number;
  status: string;
  created_at: string;
}

@Injectable({ providedIn: 'root' })
export class ResumeService {
  private readonly apiUrl = `${environment.apiUrl}/api/v1/resumes`;

  constructor(private http: HttpClient) {}

  uploadResume(file: File): Observable<ResumeResponse> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<ResumeResponse>(`${this.apiUrl}/upload`, formData);
  }

  getResumes(): Observable<ResumeResponse[]> {
    return this.http.get<ResumeResponse[]>(this.apiUrl);
  }

  getResume(id: number): Observable<ResumeResponse> {
    return this.http.get<ResumeResponse>(`${this.apiUrl}/${id}`);
  }

  deleteResume(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
