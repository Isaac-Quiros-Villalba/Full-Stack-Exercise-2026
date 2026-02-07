import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import type {
  Claim,
  ClaimWithDamages,
  ClaimCreate,
  ClaimUpdate,
} from '../models/claim.model';

@Injectable({ providedIn: 'root' })
export class ClaimService {
  private readonly baseUrl = '/api/claims';

  constructor(private readonly http: HttpClient) {}

  list(status?: string): Observable<Claim[]> {
    let params = new HttpParams();
    if (status != null && status !== '') {
      params = params.set('status', status);
    }
    return this.http.get<Claim[]>(this.baseUrl, { params });
  }

  getById(id: string): Observable<ClaimWithDamages> {
    return this.http.get<ClaimWithDamages>(`${this.baseUrl}/${id}`);
  }

  create(data: ClaimCreate): Observable<Claim> {
    return this.http.post<Claim>(this.baseUrl, data);
  }

  update(id: string, data: ClaimUpdate): Observable<Claim> {
    return this.http.patch<Claim>(`${this.baseUrl}/${id}`, data);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
