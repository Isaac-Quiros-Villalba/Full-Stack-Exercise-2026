import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { RouterLink } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { ClaimService } from '../../services/claim.service';

@Component({
  selector: 'app-claim-new',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './claim-new.component.html',
  styleUrl: './claim-new.component.scss',
})
export class ClaimNewComponent {
  private readonly claimService = inject(ClaimService);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);

  form = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.minLength(1)]],
    description: ['', Validators.required],
  });

  submitting = false;
  error: string | null = null;

  /** Tooltip for the Create button when disabled due to missing required fields. */
  get createButtonDisabledTitle(): string | null {
    if (!this.form.invalid) return null;
    const messages: string[] = [];
    if (this.form.get('title')?.invalid) messages.push('Title is required.');
    if (this.form.get('description')?.invalid) messages.push('Description is required.');
    return messages.length ? messages.join(' ') : null;
  }

  onSubmit(): void {
    if (this.form.invalid || this.submitting) return;
    this.error = null;
    this.submitting = true;
    this.claimService.create(this.form.getRawValue()).subscribe({
      next: (claim) => {
        this.router.navigate(['/claims', claim.id]);
      },
      error: (err) => {
        this.error = err?.error?.message ?? 'Failed to create claim';
        this.submitting = false;
      },
    });
  }
}
