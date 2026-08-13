import { Component, signal, inject, OnInit, computed } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import {
  AnalysisService,
  ResumeAnalysisResponse,
} from '../../core/services/analysis.service';
import { NavbarComponent } from '../../shared/navbar/navbar.component';

type TabId =
  | 'summary'
  | 'skills'
  | 'strengths'
  | 'weaknesses'
  | 'ats'
  | 'improvements'
  | 'experience'
  | 'education';

interface Tab {
  id: TabId;
  label: string;
  icon: string;
}

@Component({
  selector: 'app-analysis',
  imports: [NavbarComponent, RouterLink, DatePipe],
  templateUrl: './analysis.component.html',
  styleUrl: './analysis.component.css',
})
export class AnalysisComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private analysisService = inject(AnalysisService);

  isLoading = signal(false);
  loadingProgress = signal(0);
  displayProgress = computed(() => Math.round(this.loadingProgress()));
  error = signal('');
  analysis = signal<ResumeAnalysisResponse | null>(null);
  analysisHistory = signal<ResumeAnalysisResponse[]>([]);
  activeTab = signal<TabId>('summary');

  tabs: Tab[] = [
    { id: 'summary',      label: 'Summary',     icon: 'M9 12h6M9 8h6M9 16h4M5 3h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2z' },
    { id: 'skills',       label: 'Skills',      icon: 'M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z' },
    { id: 'strengths',    label: 'Strengths',   icon: 'M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z' },
    { id: 'weaknesses',   label: 'Weaknesses',  icon: 'M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z' },
    { id: 'ats',          label: 'ATS Tips',    icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4' },
    { id: 'improvements', label: 'Improvements',icon: 'M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z' },
    { id: 'experience',   label: 'Experience',  icon: 'M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z' },
    { id: 'education',    label: 'Education',   icon: 'M12 14l9-5-9-5-9 5 9 5zm0 0l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z' },
  ];

  // SVG circle score ring
  readonly circumference = 2 * Math.PI * 54; // r=54

  scoreDashOffset = computed(() => {
    const score = this.analysis()?.overall_score ?? 0;
    return this.circumference - (score / 100) * this.circumference;
  });

  scoreColor = computed(() => {
    const score = this.analysis()?.overall_score ?? 0;
    if (score >= 80) return '#10b981';
    if (score >= 60) return '#f59e0b';
    return '#ef4444';
  });

  scoreLabel = computed(() => {
    const score = this.analysis()?.overall_score ?? 0;
    if (score >= 80) return 'Excellent';
    if (score >= 60) return 'Good';
    if (score >= 40) return 'Fair';
    return 'Needs Work';
  });

  private resumeId!: number;
  private progressInterval: any;

  ngOnInit(): void {
    this.resumeId = Number(this.route.snapshot.paramMap.get('resumeId'));
    if (!this.resumeId) {
      this.router.navigate(['/dashboard']);
      return;
    }
    this.loadHistory();
  }

  loadHistory(): void {
    this.isLoading.set(true);
    this.error.set('');

    this.analysisService.getAnalysisHistory(this.resumeId).subscribe({
      next: (history) => {
        if (history && history.length > 0) {
          // Sort by date descending (newest first) just in case
          history.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
          this.analysisHistory.set(history);
          this.analysis.set(history[0]);
          this.isLoading.set(false);
        } else {
          // No history exists, trigger a new analysis
          this.triggerNewAnalysis();
        }
      },
      error: (err) => {
        // Fallback: try triggering a new one if history fetch fails
        this.triggerNewAnalysis();
      }
    });
  }

  triggerNewAnalysis(): void {
    this.isLoading.set(true);
    this.loadingProgress.set(0);
    this.error.set('');

    // Simulate progress
    this.progressInterval = setInterval(() => {
      this.loadingProgress.update(val => {
        if (val >= 99) return 99;
        return val + (99 - val) * 0.1; // Slow down as it approaches 99
      });
    }, 500);

    this.analysisService.analyzeResume(this.resumeId).subscribe({
      next: (data) => {
        clearInterval(this.progressInterval);
        this.loadingProgress.set(100);
        
        // Small delay to let user see 100%
        setTimeout(() => {
          this.analysis.set(data);
          this.analysisHistory.update(history => [data, ...history]);
          this.isLoading.set(false);
        }, 500);
      },
      error: (err) => {
        clearInterval(this.progressInterval);
        this.error.set(
          err?.error?.detail || 'Analysis failed. Please try again.'
        );
        this.isLoading.set(false);
      },
    });
  }

  loadAnalysis(item: ResumeAnalysisResponse): void {
    this.analysis.set(item);
  }

  setTab(id: TabId): void {
    this.activeTab.set(id);
  }

  getProficiencyClass(proficiency: string): string {
    switch (proficiency.toLowerCase()) {
      case 'expert':
      case 'advanced': return 'skill-expert';
      case 'intermediate': return 'skill-intermediate';
      default: return 'skill-beginner';
    }
  }

  getCategoryColor(category: string): string {
    const colors: Record<string, string> = {
      'technical': 'badge-info',
      'soft': 'badge-accent',
      'language': 'badge-success',
      'tool': 'badge-warning',
      'framework': 'badge-info',
    };
    return colors[category.toLowerCase()] || 'badge-accent';
  }
}
