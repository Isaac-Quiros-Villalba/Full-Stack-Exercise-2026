import mongoose from 'mongoose';
import type { Severity } from '../types';

export interface IDamageDoc extends mongoose.Document {
  claimId: mongoose.Types.ObjectId;
  part: string;
  severity: Severity;
  imageUrl: string;
  price: number;
  score: number;
  createdAt: Date;
  updatedAt: Date;
}

const damageSchema = new mongoose.Schema<IDamageDoc>(
  {
    claimId: { type: mongoose.Schema.Types.ObjectId, ref: 'Claim', required: true },
    part: { type: String, required: true, minlength: 1 },
    severity: { type: String, required: true, enum: ['low', 'mid', 'high'] },
    imageUrl: { type: String, required: true, minlength: 1 },
    price: { type: Number, required: true, min: 0 },
    score: { type: Number, required: true, min: 1, max: 10, default: 5 },
  },
  { timestamps: true }
);

export const DamageModel = mongoose.model<IDamageDoc>('Damage', damageSchema);
