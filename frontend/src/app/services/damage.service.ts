import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import type { Damage, DamageCreate, DamageUpdate } from '../models/damage.model';

@Injectable({ providedIn: 'root' })
export class DamageService {
  private readonly baseUrl = '/api/claims';

  constructor(private readonly http: HttpClient) {}

  listByClaimId(claimId: string): Observable<Damage[]> {
    return this.http.get<Damage[]>(`${this.baseUrl}/${claimId}/damages`);
  }

  getById(claimId: string, damageId: string): Observable<Damage> {
    return this.http.get<Damage>(`${this.baseUrl}/${claimId}/damages/${damageId}`);
  }

  create(claimId: string, data: DamageCreate): Observable<Damage> {
    return this.http.post<Damage>(`${this.baseUrl}/${claimId}/damages`, data);
  }

  update(claimId: string, damageId: string, data: DamageUpdate): Observable<Damage> {
    return this.http.patch<Damage>(
      `${this.baseUrl}/${claimId}/damages/${damageId}`,
      data
    );
  }

  delete(claimId: string, damageId: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${claimId}/damages/${damageId}`);
  }
}
