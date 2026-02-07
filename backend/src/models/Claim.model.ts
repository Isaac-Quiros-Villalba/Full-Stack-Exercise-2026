import mongoose from 'mongoose';
import type { ClaimStatus } from '../types';

export interface IClaimDoc extends mongoose.Document {
  title: string;
  description: string;
  status: ClaimStatus;
  createdAt: Date;
  updatedAt: Date;
}

const claimSchema = new mongoose.Schema<IClaimDoc>(
  {
    title: { type: String, required: true, minlength: 1 },
    description: { type: String, required: true },
    status: {
      type: String,
      required: true,
      enum: ['Pending', 'In Review', 'Finished', 'Canceled'],
      default: 'Pending',
    },
  },
  { timestamps: true }
);

export const ClaimModel = mongoose.model<IClaimDoc>('Claim', claimSchema);
