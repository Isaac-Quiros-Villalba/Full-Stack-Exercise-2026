import type { Damage } from './damage.model';

export type ClaimStatus = 'Pending' | 'In Review' | 'Finished' | 'Canceled';

export interface Claim {
  id: string;
  title: string;
  description: string;
  status: ClaimStatus;
  totalAmount: number;
}

export interface ClaimWithDamages extends Claim {
  damages: Damage[];
}

export interface ClaimCreate {
  title: string;
  description: string;
  status?: ClaimStatus;
}

export interface ClaimUpdate {
  title?: string;
  description?: string;
  status?: ClaimStatus;
}
