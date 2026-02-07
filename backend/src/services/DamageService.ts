import { ClaimRepository } from '../repositories/ClaimRepository';
import { DamageRepository } from '../repositories/DamageRepository';
import type { DamageCreateDto, DamageDto, DamageUpdateDto } from '../types';

const PENDING = 'Pending';

export class DamageService {
  constructor(
    private readonly damageRepository: DamageRepository,
    private readonly claimRepository: ClaimRepository
  ) {}

  /** Returns error message if damages cannot be managed (claim not Pending). */
  private async ensureClaimPending(claimId: string): Promise<string | null> {
    const claim = await this.claimRepository.findById(claimId);
    if (!claim) return 'Claim not found';
    if (claim.status !== PENDING) return 'Damages can only be managed when claim status is Pending';
    return null;
  }

  async listByClaimId(claimId: string): Promise<DamageDto[]> {
    return this.damageRepository.findByClaimId(claimId);
  }

  async getById(claimId: string, damageId: string): Promise<DamageDto | null> {
    const doc = await this.damageRepository.findById(claimId, damageId);
    if (!doc) return null;
    return {
      id: doc._id.toString(),
      part: doc.part,
      severity: doc.severity as DamageDto['severity'],
      imageUrl: doc.imageUrl,
      price: doc.price,
      score: doc.score,
    };
  }

  async create(
    claimId: string,
    data: DamageCreateDto
  ): Promise<{ damage: DamageDto | null; error?: string }> {
    const err = await this.ensureClaimPending(claimId);
    if (err) return { damage: null, error: err };
    const damage = await this.damageRepository.create(claimId, data);
    return { damage };
  }

  async update(
    claimId: string,
    damageId: string,
    data: DamageUpdateDto
  ): Promise<{ damage: DamageDto | null; error?: string }> {
    const err = await this.ensureClaimPending(claimId);
    if (err) return { damage: null, error: err };
    const damage = await this.damageRepository.update(claimId, damageId, data);
    if (!damage) return { damage: null, error: 'Not found' };
    return { damage };
  }

  async delete(claimId: string, damageId: string): Promise<{ deleted: boolean; error?: string }> {
    const err = await this.ensureClaimPending(claimId);
    if (err) return { deleted: false, error: err };
    const deleted = await this.damageRepository.delete(claimId, damageId);
    return { deleted };
  }
}
