import {
  Component,
  signal,
  inject,
  OnInit,
  HostListener,
} from '@angular/core';
import { Router } from '@angular/router';
import { DatePipe } from '@angular/common';
import { ResumeService, ResumeResponse } from '../../core/services/resume.service';
import { NavbarComponent } from '../../shared/navbar/navbar.component';

@Component({
  selector: 'app-dashboard',
  imports: [NavbarComponent, DatePipe],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css',
})
export class DashboardComponent implements OnInit {
  private resumeService = inject(ResumeService);
  private router = inject(Router);

  resumes = signal<ResumeResponse[]>([]);
  isLoading = signal(true);
  isUploading = signal(false);
  isDragging = signal(false);
  uploadError = signal('');
  uploadSuccess = signal('');
  deleteConfirmId = signal<number | null>(null);

  ngOnInit(): void {
    this.loadResumes();
  }

  loadResumes(): void {
    this.isLoading.set(true);
    this.resumeService.getResumes().subscribe({
      next: (data) => {
        this.resumes.set(data);
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
      },
    });
  }

  onFileSelect(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) {
      this.uploadFile(file);
      input.value = '';
    }
  }

  @HostListener('dragover', ['$event'])
  onDragOver(e: DragEvent): void {
    e.preventDefault();
    this.isDragging.set(true);
  }

  @HostListener('dragleave', ['$event'])
  onDragLeave(e: DragEvent): void {
    e.preventDefault();
    this.isDragging.set(false);
  }

  @HostListener('drop', ['$event'])
  onDrop(e: DragEvent): void {
    e.preventDefault();
    this.isDragging.set(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) {
      this.uploadFile(file);
    }
  }

  onDropZoneDrop(e: DragEvent): void {
    e.preventDefault();
    this.isDragging.set(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) {
      this.uploadFile(file);
    }
  }

  private uploadFile(file: File): void {
    const allowedTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ];
    if (!allowedTypes.includes(file.type)) {
      this.uploadError.set('Please upload a PDF or Word document (.pdf, .doc, .docx)');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      this.uploadError.set('File size must be under 10 MB');
      return;
    }

    this.uploadError.set('');
    this.uploadSuccess.set('');
    this.isUploading.set(true);

    this.resumeService.uploadResume(file).subscribe({
      next: (res) => {
        this.isUploading.set(false);
        this.uploadSuccess.set(`"${res.file_name}" uploaded successfully!`);
        this.loadResumes();
        setTimeout(() => this.uploadSuccess.set(''), 4000);
      },
      error: (err) => {
        this.isUploading.set(false);
        this.uploadError.set(
          err?.error?.detail || 'Upload failed. Please try again.'
        );
      },
    });
  }

  confirmDelete(id: number): void {
    this.deleteConfirmId.set(id);
  }

  cancelDelete(): void {
    this.deleteConfirmId.set(null);
  }

  deleteResume(id: number): void {
    this.resumeService.deleteResume(id).subscribe({
      next: () => {
        this.deleteConfirmId.set(null);
        this.resumes.update((list) => list.filter((r) => r.id !== id));
      },
      error: () => {
        this.deleteConfirmId.set(null);
      },
    });
  }

  analyzeResume(id: number): void {
    this.router.navigate(['/analysis', id]);
  }

  formatFileSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  getStatusClass(status: string): string {
    switch (status.toLowerCase()) {
      case 'completed': return 'badge-success';
      case 'pending': return 'badge-warning';
      case 'processing': return 'badge-info';
      case 'failed': return 'badge-danger';
      default: return 'badge-accent';
    }
  }
}
