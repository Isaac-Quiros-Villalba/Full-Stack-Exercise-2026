/**
 * Shared types aligned with OpenAPI contract.
 */

export const CLAIM_STATUSES = ['Pending', 'In Review', 'Finished', 'Canceled'] as const;
export type ClaimStatus = (typeof CLAIM_STATUSES)[number];

export const SEVERITIES = ['low', 'mid', 'high'] as const;
export type Severity = (typeof SEVERITIES)[number];

export interface ClaimDto {
  id: string;
  title: string;
  description: string;
  status: ClaimStatus;
  totalAmount: number;
}

export interface ClaimWithDamagesDto extends ClaimDto {
  damages: DamageDto[];
}

export interface ClaimCreateDto {
  title: string;
  description: string;
  status?: ClaimStatus;
}

export interface ClaimUpdateDto {
  title?: string;
  description?: string;
  status?: ClaimStatus;
}

export interface DamageDto {
  id: string;
  part: string;
  severity: Severity;
  imageUrl: string;
  price: number;
  score: number;
}

export interface DamageCreateDto {
  part: string;
  severity: Severity;
  imageUrl: string;
  price: number;
  score?: number;
}

export interface DamageUpdateDto {
  part?: string;
  severity?: Severity;
  imageUrl?: string;
  price?: number;
  score?: number;
}
