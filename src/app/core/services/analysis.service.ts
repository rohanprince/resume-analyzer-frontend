import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface SkillAnalysis {
  name: string;
  category: string;
  proficiency: string;
}

export interface ExperienceAnalysis {
  title: string;
  company: string;
  duration: string;
  description: string;
}

export interface EducationAnalysis {
  degree: string;
  field: string;
  institution: string;
}

export interface ResumeAnalysisResult {
  overall_score: number;
  summary: string;
  skills: SkillAnalysis[];
  strengths: string[];
  weaknesses: string[];
  missing_skills: string[];
  experience_analysis: ExperienceAnalysis[];
  education_analysis: EducationAnalysis[];
  ats_suggestions: string[];
  resume_improvements: string[];
}

export interface ResumeAnalysisResponse {
  id: number;
  resume_id: number;
  overall_score: number;
  analysis_result: ResumeAnalysisResult;
  model_name: string;
  status: string;
  created_at: string;
}

@Injectable({ providedIn: 'root' })
export class AnalysisService {
  private readonly apiUrl = `${environment.apiUrl}/api/v1/resumes`;

  constructor(private http: HttpClient) {}

  analyzeResume(resumeId: number): Observable<ResumeAnalysisResponse> {
    return this.http.post<ResumeAnalysisResponse>(
      `${this.apiUrl}/${resumeId}/analyze`,
      {}
    );
  }

  getLatestAnalysis(resumeId: number): Observable<ResumeAnalysisResponse> {
    return this.http.get<ResumeAnalysisResponse>(
      `${this.apiUrl}/${resumeId}/analysis`
    );
  }

  getAnalysisHistory(resumeId: number): Observable<ResumeAnalysisResponse[]> {
    return this.http.get<ResumeAnalysisResponse[]>(
      `${this.apiUrl}/${resumeId}/analysis/history`
    );
  }
}
