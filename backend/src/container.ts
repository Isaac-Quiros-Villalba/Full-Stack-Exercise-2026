import { ClaimModel } from './models/Claim.model';
import { DamageModel } from './models/Damage.model';
import { ClaimRepository } from './repositories/ClaimRepository';
import { DamageRepository } from './repositories/DamageRepository';
import { ClaimService } from './services/ClaimService';
import { DamageService } from './services/DamageService';

/**
 * Simple DI container: builds the dependency graph and exposes services.
 * Ensures decoupling and testability (tests can inject mocks).
 */
export function createContainer(): {
  claimService: ClaimService;
  damageService: DamageService;
} {
  const claimRepository = new ClaimRepository(ClaimModel, DamageModel);
  const damageRepository = new DamageRepository(DamageModel);
  const claimService = new ClaimService(claimRepository, damageRepository);
  const damageService = new DamageService(damageRepository, claimRepository);
  return { claimService, damageService };
}
