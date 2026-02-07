export type Severity = 'low' | 'mid' | 'high';

export interface Damage {
  id: string;
  part: string;
  severity: Severity;
  imageUrl: string;
  price: number;
  score: number;
}

export interface DamageCreate {
  part: string;
  severity: Severity;
  imageUrl: string;
  price: number;
  score?: number;
}

export interface DamageUpdate {
  part?: string;
  severity?: Severity;
  imageUrl?: string;
  price?: number;
  score?: number;
}
