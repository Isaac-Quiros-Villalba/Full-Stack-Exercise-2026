import { Component, inject, OnInit } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ClaimService } from '../../services/claim.service';
import type { Claim } from '../../models/claim.model';

@Component({
  selector: 'app-claim-list',
  standalone: true,
  imports: [CurrencyPipe, RouterLink],
  templateUrl: './claim-list.component.html',
  styleUrl: './claim-list.component.scss',
})
export class ClaimListComponent implements OnInit {
  private readonly claimService = inject(ClaimService);

  claims: Claim[] = [];
  loading = true;
  error: string | null = null;

  ngOnInit(): void {
    this.claimService.list().subscribe({
      next: (list) => {
        this.claims = list;
        this.loading = false;
      },
      error: (err) => {
        this.error = err?.message ?? 'Failed to load claims';
        this.loading = false;
      },
    });
  }
}
