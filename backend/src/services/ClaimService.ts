import { ClaimRepository } from '../repositories/ClaimRepository';
import { DamageRepository } from '../repositories/DamageRepository';
import type {
  ClaimCreateDto,
  ClaimDto,
  ClaimUpdateDto,
  ClaimWithDamagesDto,
} from '../types';
import type { IClaimDoc } from '../models/Claim.model';

const PENDING = 'Pending';
const FINISHED = 'Finished';
const CANCELED = 'Canceled';
const MIN_DESCRIPTION_LENGTH_FOR_HIGH = 101;

export class ClaimService {
  constructor(
    private readonly claimRepository: ClaimRepository,
    private readonly damageRepository: DamageRepository
  ) {}

  async list(status?: string): Promise<ClaimDto[]> {
    return this.claimRepository.findAll(status);
  }

  async getById(id: string): Promise<ClaimWithDamagesDto | null> {
    const claim = await this.claimRepository.findById(id);
    if (!claim) return null;
    const damages = await this.damageRepository.findByClaimId(id);
    const totalAmount = await this.claimRepository.computeTotalForClaim(claim._id);
    return {
      id: claim._id.toString(),
      title: claim.title,
      description: claim.description,
      status: claim.status as ClaimDto['status'],
      totalAmount,
      damages,
    };
  }

  async create(data: ClaimCreateDto): Promise<ClaimDto> {
    return this.claimRepository.create(data);
  }

  async update(id: string, data: ClaimUpdateDto): Promise<{ claim: ClaimDto | null; error?: string }> {
    const claim = await this.claimRepository.findById(id);
    if (!claim) return { claim: null };

    if (data.status === FINISHED) {
      const validation = await this.validateTransitionToFinished(claim, data.description);
      if (!validation.valid) return { claim: null, error: validation.message };
    }
    if (data.status === CANCELED) {
      if (claim.status !== PENDING) {
        return { claim: null, error: 'Canceled is only allowed from Pending status' };
      }
    }

    const updated = await this.claimRepository.update(id, data);
    return { claim: updated };
  }

  async delete(id: string): Promise<boolean> {
    return this.claimRepository.delete(id);
  }

  /**
   * Business rule: claim with at least one high-severity damage requires
   * description length > 100 to transition to Finished.
   */
  private async validateTransitionToFinished(
    claim: IClaimDoc,
    descriptionOverride?: string
  ): Promise<{ valid: boolean; message?: string }> {
    const damages = await this.damageRepository.findByClaimId(claim._id.toString());
    const hasHighSeverity = damages.some((d) => d.severity === 'high');
    if (!hasHighSeverity) return { valid: true };
    const description = descriptionOverride ?? claim.description ?? '';
    const descLen = description.length;
    if (descLen < MIN_DESCRIPTION_LENGTH_FOR_HIGH) {
      return {
        valid: false,
        message:
          'Description must have more than 100 characters when claim has high-severity damages',
      };
    }
    return { valid: true };
  }
}
