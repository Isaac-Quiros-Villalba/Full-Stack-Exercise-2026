import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'claims' },
  { path: 'claims', loadComponent: () => import('./pages/claim-list/claim-list.component').then(m => m.ClaimListComponent) },
  { path: 'claims/new', loadComponent: () => import('./pages/claim-new/claim-new.component').then(m => m.ClaimNewComponent) },
  { path: 'claims/:id', loadComponent: () => import('./pages/claim-detail/claim-detail.component').then(m => m.ClaimDetailComponent) },
];
