import mongoose from 'mongoose';
import { IClaimDoc } from '../models/Claim.model';
import { IDamageDoc } from '../models/Damage.model';
import type { ClaimCreateDto, ClaimDto, ClaimUpdateDto } from '../types';

/** Tipo compatible con documento completo o resultado de .lean() (solo campos usados). */
type ClaimLike = {
  _id: mongoose.Types.ObjectId;
  title: string;
  description: string;
  status: string;
};

function toClaimDto(doc: ClaimLike, totalAmount: number): ClaimDto {
  return {
    id: doc._id.toString(),
    title: doc.title,
    description: doc.description,
    status: doc.status as ClaimDto['status'],
    totalAmount,
  };
}

export class ClaimRepository {
  constructor(
    private readonly claimModel: mongoose.Model<IClaimDoc>,
    private readonly damageModel: mongoose.Model<IDamageDoc>
  ) {}

  async findAll(status?: string): Promise<ClaimDto[]> {
    const filter = status ? { status } : {};
    const claims = await this.claimModel.find(filter).lean().exec() as ClaimLike[];
    const dtos: ClaimDto[] = [];
    for (const c of claims) {
      const total = await this.computeTotalForClaim(c._id);
      dtos.push(toClaimDto(c, total));
    }
    return dtos;
  }

  async findById(id: string): Promise<IClaimDoc | null> {
    if (!mongoose.isValidObjectId(id)) return null;
    return this.claimModel.findById(id).exec();
  }

  async create(data: ClaimCreateDto): Promise<ClaimDto> {
    const doc = await this.claimModel.create({
      title: data.title,
      description: data.description,
      status: data.status ?? 'Pending',
    });
    return toClaimDto(doc, 0);
  }

  async update(id: string, data: ClaimUpdateDto): Promise<ClaimDto | null> {
    if (!mongoose.isValidObjectId(id)) return null;
    const doc = await this.claimModel
      .findByIdAndUpdate(id, { $set: data }, { new: true })
      .exec();
    if (!doc) return null;
    const total = await this.computeTotalForClaim(doc._id);
    return toClaimDto(doc, total);
  }

  async delete(id: string): Promise<boolean> {
    if (!mongoose.isValidObjectId(id)) return false;
    const result = await this.claimModel.deleteOne({ _id: id }).exec();
    return result.deletedCount === 1;
  }

  async computeTotalForClaim(claimId: mongoose.Types.ObjectId): Promise<number> {
    const result = await this.damageModel
      .aggregate([
        { $match: { claimId } },
        { $group: { _id: null, total: { $sum: '$price' } } },
      ])
      .exec();
    return result[0]?.total ?? 0;
  }
}
