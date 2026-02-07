import mongoose from 'mongoose';
import { IDamageDoc } from '../models/Damage.model';
import type { DamageCreateDto, DamageDto, DamageUpdateDto } from '../types';

/** Tipo compatible con documento completo o resultado de .lean() (solo campos usados). */
type DamageLike = {
  _id: mongoose.Types.ObjectId;
  part: string;
  severity: string;
  imageUrl: string;
  price: number;
  score: number;
};

function toDamageDto(doc: DamageLike): DamageDto {
  return {
    id: doc._id.toString(),
    part: doc.part,
    severity: doc.severity as DamageDto['severity'],
    imageUrl: doc.imageUrl,
    price: doc.price,
    score: doc.score,
  };
}

export class DamageRepository {
  constructor(private readonly damageModel: mongoose.Model<IDamageDoc>) {}

  async findByClaimId(claimId: string): Promise<DamageDto[]> {
    if (!mongoose.isValidObjectId(claimId)) return [];
    const docs = await this.damageModel.find({ claimId }).lean().exec();
    return docs.map(toDamageDto);
  }

  async findById(claimId: string, damageId: string): Promise<IDamageDoc | null> {
    if (!mongoose.isValidObjectId(claimId) || !mongoose.isValidObjectId(damageId))
      return null;
    return this.damageModel
      .findOne({ _id: damageId, claimId })
      .exec();
  }

  async create(claimId: string, data: DamageCreateDto): Promise<DamageDto> {
    const doc = await this.damageModel.create({
      claimId: new mongoose.Types.ObjectId(claimId),
      part: data.part,
      severity: data.severity,
      imageUrl: data.imageUrl,
      price: data.price,
      score: data.score ?? 5,
    });
    return toDamageDto(doc);
  }

  async update(
    claimId: string,
    damageId: string,
    data: DamageUpdateDto
  ): Promise<DamageDto | null> {
    if (!mongoose.isValidObjectId(claimId) || !mongoose.isValidObjectId(damageId))
      return null;
    const doc = await this.damageModel
      .findOneAndUpdate(
        { _id: damageId, claimId },
        { $set: data as Record<string, unknown> },
        { new: true }
      )
      .exec();
    return doc ? toDamageDto(doc) : null;
  }

  async delete(claimId: string, damageId: string): Promise<boolean> {
    if (!mongoose.isValidObjectId(claimId) || !mongoose.isValidObjectId(damageId))
      return false;
    const result = await this.damageModel
      .deleteOne({ _id: damageId, claimId })
      .exec();
    return result.deletedCount === 1;
  }
}
