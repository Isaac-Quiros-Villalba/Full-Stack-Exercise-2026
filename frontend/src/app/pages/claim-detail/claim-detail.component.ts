import {
  Component,
  inject,
  OnInit,
  computed,
  signal,
  ChangeDetectionStrategy,
} from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { ClaimService } from '../../services/claim.service';
import { DamageService } from '../../services/damage.service';
import type { ClaimWithDamages, ClaimStatus } from '../../models/claim.model';
import type { Damage, DamageCreate, Severity } from '../../models/damage.model';

const SEVERITIES: Severity[] = ['low', 'mid', 'high'];

@Component({
  selector: 'app-claim-detail',
  standalone: true,
  imports: [CurrencyPipe, ReactiveFormsModule, RouterLink],
  templateUrl: './claim-detail.component.html',
  styleUrl: './claim-detail.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClaimDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly claimService = inject(ClaimService);
  private readonly damageService = inject(DamageService);
  private readonly fb = inject(FormBuilder);

  readonly claim = signal<ClaimWithDamages | null>(null);
  readonly damages = signal<Damage[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly submittingDamage = signal(false);
  readonly damageError = signal<string | null>(null);
  /** ID of the damage being edited, or null if none. */
  readonly editingDamageId = signal<string | null>(null);
  readonly savingEdit = signal(false);
  /** Whether the "add damage" form is visible (shown when user clicks "Add damage"). */
  readonly showAddDamageForm = signal(false);
  readonly updatingStatus = signal(false);
  readonly statusError = signal<string | null>(null);
  readonly editingDescription = signal(false);
  readonly savingDescription = signal(false);
  readonly descriptionError = signal<string | null>(null);

  readonly totalAmount = computed(() => {
    const list = this.damages();
    return list.reduce((sum, d) => sum + d.price, 0);
  });

  readonly canManageDamages = computed(() => {
    const c = this.claim();
    return c?.status === 'Pending';
  });

  /** When In Review with a high-severity damage, description must have at least 100 characters to mark finished. */
  readonly canMarkFinished = computed(() => {
    const c = this.claim();
    const list = this.damages();
    if (!c || c.status !== 'In Review') return true;
    const hasHighSeverity = list.some((d) => d.severity === 'high');
    if (!hasHighSeverity) return true;
    return (c.description?.length ?? 0) >= 100;
  });

  /** Tooltip for status buttons when disabled (editing damage or updating status). */
  readonly statusButtonDisabledTitle = computed(() => {
    if (this.updatingStatus()) return 'Wait for the status update to complete.';
    if (this.editingDamageId()) return 'Finish or cancel editing the damage before changing the status.';
    return null;
  });

  /** Tooltip for Mark In Review button when disabled (includes no-damages rule). */
  readonly markInReviewDisabledTitle = computed(() => {
    if (this.claim()?.status !== 'Pending') return null;
    const general = this.statusButtonDisabledTitle();
    if (general) return general;
    if (this.damages().length === 0) return 'Add at least one damage before marking in review.';
    return null;
  });

  /** Tooltip for Mark Finished button when disabled (includes description length rule). */
  readonly markFinishedDisabledTitle = computed(() => {
    if (this.claim()?.status !== 'In Review') return null;
    const general = this.statusButtonDisabledTitle();
    if (general) return general;
    if (!this.canMarkFinished()) return 'Description must have at least 100 characters when there is a high-severity damage.';
    return null;
  });

  readonly severities = SEVERITIES;

  damageForm = this.fb.nonNullable.group({
    part: ['', [Validators.required, Validators.minLength(1)]],
    severity: ['low' as Severity, Validators.required],
    imageUrl: ['', [Validators.required, Validators.minLength(1)]],
    price: [0, [Validators.required, Validators.min(0)]],
    score: [5, [Validators.required, Validators.min(1), Validators.max(10)]],
  });

  /** Tooltip for the Add damage submit button when disabled due to invalid form. */
  get addDamageButtonDisabledTitle(): string | null {
    if (!this.damageForm.invalid) return null;
    const messages: string[] = [];
    if (this.damageForm.get('part')?.invalid) messages.push('Part is required.');
    if (this.damageForm.get('severity')?.invalid) messages.push('Severity is required.');
    if (this.damageForm.get('imageUrl')?.invalid) messages.push('Image URL is required.');
    if (this.damageForm.get('price')?.invalid) messages.push('Price is required, non-negative.');
    if (this.damageForm.get('score')?.invalid) messages.push('Score must be between 1 and 10.');
    return messages.length ? messages.join(' ') : null;
  }

  editDamageForm = this.fb.nonNullable.group({
    part: ['', [Validators.required, Validators.minLength(1)]],
    severity: ['low' as Severity, Validators.required],
    imageUrl: ['', [Validators.required, Validators.minLength(1)]],
    price: [0, [Validators.required, Validators.min(0)]],
    score: [5, [Validators.required, Validators.min(1), Validators.max(10)]],
  });

  /** Tooltip for the Save button (edit damage) when disabled due to invalid form. */
  get editDamageButtonDisabledTitle(): string | null {
    if (!this.editDamageForm.invalid) return null;
    const messages: string[] = [];
    if (this.editDamageForm.get('part')?.invalid) messages.push('Part is required.');
    if (this.editDamageForm.get('severity')?.invalid) messages.push('Severity is required.');
    if (this.editDamageForm.get('imageUrl')?.invalid) messages.push('Image URL is required.');
    if (this.editDamageForm.get('price')?.invalid) messages.push('Price is required, non-negative.');
    if (this.editDamageForm.get('score')?.invalid) messages.push('Score must be between 1 and 10.');
    return messages.length ? messages.join(' ') : null;
  }

  claimEditForm = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.minLength(1)]],
    description: ['', Validators.required],
  });

  private claimId(): string {
    return this.route.snapshot.paramMap.get('id') ?? '';
  }

  ngOnInit(): void {
    const id = this.claimId();
    if (!id) {
      this.loading.set(false);
      this.error.set('Invalid claim id');
      return;
    }
    this.claimService.getById(id).subscribe({
      next: (c) => {
        this.claim.set(c);
        this.damages.set(c.damages ?? []);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(err?.error?.message ?? 'Failed to load claim');
        this.loading.set(false);
      },
    });
  }

  addDamage(): void {
    if (this.damageForm.invalid || this.submittingDamage() || !this.canManageDamages()) return;
    this.damageError.set(null);
    this.submittingDamage.set(true);
    const value = this.damageForm.getRawValue();
    const body: DamageCreate = {
      part: value.part,
      severity: value.severity,
      imageUrl: value.imageUrl,
      price: value.price,
      score: value.score,
    };
    this.damageService.create(this.claimId(), body).subscribe({
      next: (damage) => {
        this.damages.update((list) => [...list, damage]);
        this.damageForm.reset({
          part: '',
          severity: 'low',
          imageUrl: '',
          price: 0,
          score: 5,
        });
        this.showAddDamageForm.set(false);
        this.submittingDamage.set(false);
      },
      error: (err) => {
        this.damageError.set(err?.error?.message ?? 'Failed to add damage');
        this.submittingDamage.set(false);
      },
    });
  }

  removeDamage(damage: Damage): void {
    if (!this.canManageDamages()) return;
    this.damageService.delete(this.claimId(), damage.id).subscribe({
      next: () => {
        this.damages.update((list) => list.filter((d) => d.id !== damage.id));
      },
      error: (err) => {
        this.damageError.set(err?.error?.message ?? 'Failed to delete damage');
      },
    });
  }

  startEditDamage(damage: Damage): void {
    if (!this.canManageDamages()) return;
    this.damageError.set(null);
    this.editDamageForm.patchValue({
      part: damage.part,
      severity: damage.severity,
      imageUrl: damage.imageUrl,
      price: damage.price,
      score: damage.score,
    });
    this.editingDamageId.set(damage.id);
  }

  cancelEditDamage(): void {
    this.editingDamageId.set(null);
  }

  showAddDamage(): void {
    this.damageError.set(null);
    this.showAddDamageForm.set(true);
  }

  hideAddDamage(): void {
    this.showAddDamageForm.set(false);
    this.damageError.set(null);
    this.damageForm.reset({
      part: '',
      severity: 'low',
      imageUrl: '',
      price: 0,
      score: 5,
    });
  }

  startEditDescription(): void {
    const c = this.claim();
    if (!c || c.status === 'Canceled' || c.status === 'Finished') return;
    this.descriptionError.set(null);
    this.claimEditForm.setValue({
      title: c.title,
      description: c.description ?? '',
    });
    this.editingDescription.set(true);
  }

  cancelEditDescription(): void {
    this.editingDescription.set(false);
    this.descriptionError.set(null);
  }

  saveClaimEdit(): void {
    if (this.claimEditForm.invalid || this.savingDescription() || this.claim()?.status === 'Canceled' || this.claim()?.status === 'Finished') return;
    const id = this.claimId();
    const value = this.claimEditForm.getRawValue();
    this.descriptionError.set(null);
    this.savingDescription.set(true);
    this.claimService.update(id, { title: value.title, description: value.description }).subscribe({
      next: (updated) => {
        this.claim.update((c) =>
          c ? { ...c, title: updated.title, description: updated.description } : null
        );
        this.editingDescription.set(false);
        this.savingDescription.set(false);
      },
      error: (err) => {
        this.descriptionError.set(err?.error?.message ?? 'Failed to update claim');
        this.savingDescription.set(false);
      },
    });
  }

  confirmCancelClaim(): void {
    const c = this.claim();
    const title = c?.title ? `"${c.title}"` : 'this claim';
    if (
      !this.updatingStatus() &&
      c?.status === 'Pending' &&
      window.confirm(`Are you sure you want to cancel ${title}? This action cannot be undone.`)
    ) {
      this.setClaimStatus('Canceled');
    }
  }

  setClaimStatus(newStatus: ClaimStatus): void {
    const id = this.claimId();
    const current = this.claim();
    if (!id || !current || this.updatingStatus()) return;
    if (newStatus === 'In Review' && this.damages().length === 0) {
      this.statusError.set('Add at least one damage before marking in review.');
      return;
    }
    if (newStatus === 'Finished' && !this.canMarkFinished()) {
      this.statusError.set('Description must have at least 100 characters when there is a high-severity damage.');
      return;
    }
    this.statusError.set(null);
    this.updatingStatus.set(true);
    this.claimService.update(id, { status: newStatus }).subscribe({
      next: (updated) => {
        this.claim.update((c) =>
          c ? { ...c, status: updated.status, totalAmount: updated.totalAmount } : null
        );
        this.updatingStatus.set(false);
      },
      error: (err) => {
        this.statusError.set(err?.error?.message ?? 'Failed to update status');
        this.updatingStatus.set(false);
      },
    });
  }

  saveEditDamage(): void {
    const id = this.editingDamageId();
    if (!id || this.editDamageForm.invalid || this.savingEdit() || !this.canManageDamages()) return;
    this.damageError.set(null);
    this.savingEdit.set(true);
    const value = this.editDamageForm.getRawValue();
    this.damageService.update(this.claimId(), id, value).subscribe({
      next: (updated) => {
        this.damages.update((list) =>
          list.map((d) => (d.id === id ? updated : d))
        );
        this.editingDamageId.set(null);
        this.savingEdit.set(false);
      },
      error: (err) => {
        this.damageError.set(err?.error?.message ?? 'Failed to update damage');
        this.savingEdit.set(false);
      },
    });
  }
}
