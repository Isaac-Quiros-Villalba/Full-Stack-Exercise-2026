import { ClaimService } from './ClaimService';
import type { ClaimRepository } from '../repositories/ClaimRepository';
import type { DamageRepository } from '../repositories/DamageRepository';
import type { ClaimDto, ClaimWithDamagesDto, ClaimCreateDto, ClaimUpdateDto } from '../types';
import type { IClaimDoc } from '../models/Claim.model';
import mongoose from 'mongoose';

function mockClaimDoc(overrides: Partial<IClaimDoc> = {}): IClaimDoc {
  return {
    _id: new mongoose.Types.ObjectId(),
    title: 'Test Claim',
    description: 'Description',
    status: 'Pending',
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  } as IClaimDoc;
}

describe('ClaimService', () => {
  let claimRepo: jest.Mocked<ClaimRepository>;
  let damageRepo: jest.Mocked<DamageRepository>;

  beforeEach(() => {
    claimRepo = {
      findAll: jest.fn(),
      findById: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      computeTotalForClaim: jest.fn(),
    } as unknown as jest.Mocked<ClaimRepository>;
    damageRepo = {
      findByClaimId: jest.fn(),
      findById: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    } as unknown as jest.Mocked<DamageRepository>;
  });

  describe('list', () => {
    it('returns result from repository', async () => {
      const list: ClaimDto[] = [
        { id: '1', title: 'A', description: 'd', status: 'Pending', totalAmount: 0 },
      ];
      claimRepo.findAll.mockResolvedValue(list);
      const service = new ClaimService(claimRepo, damageRepo);
      await expect(service.list()).resolves.toEqual(list);
      expect(claimRepo.findAll).toHaveBeenCalledWith(undefined);
    });

    it('passes status filter', async () => {
      claimRepo.findAll.mockResolvedValue([]);
      const service = new ClaimService(claimRepo, damageRepo);
      await service.list('Finished');
      expect(claimRepo.findAll).toHaveBeenCalledWith('Finished');
    });
  });

  describe('getById', () => {
    it('returns null when claim not found', async () => {
      claimRepo.findById.mockResolvedValue(null);
      const service = new ClaimService(claimRepo, damageRepo);
      await expect(service.getById('id')).resolves.toBeNull();
    });

    it('returns claim with damages and totalAmount', async () => {
      const doc = mockClaimDoc({ _id: new mongoose.Types.ObjectId() });
      claimRepo.findById.mockResolvedValue(doc);
      damageRepo.findByClaimId.mockResolvedValue([
        { id: 'd1', part: 'P', severity: 'low', imageUrl: 'http://x', price: 10, score: 5 },
      ]);
      claimRepo.computeTotalForClaim.mockResolvedValue(10);
      const service = new ClaimService(claimRepo, damageRepo);
      const result = await service.getById(doc._id.toString());
      expect(result).not.toBeNull();
      expect((result as ClaimWithDamagesDto).totalAmount).toBe(10);
      expect((result as ClaimWithDamagesDto).damages).toHaveLength(1);
    });
  });

  describe('create', () => {
    it('calls repository and returns claim', async () => {
      const dto: ClaimDto = {
        id: '1', title: 'T', description: 'D', status: 'Pending', totalAmount: 0,
      };
      claimRepo.create.mockResolvedValue(dto);
      const service = new ClaimService(claimRepo, damageRepo);
      const data: ClaimCreateDto = { title: 'T', description: 'D' };
      await expect(service.create(data)).resolves.toEqual(dto);
      expect(claimRepo.create).toHaveBeenCalledWith(data);
    });
  });

  describe('update', () => {
    it('returns null when claim not found', async () => {
      claimRepo.findById.mockResolvedValue(null);
      const service = new ClaimService(claimRepo, damageRepo);
      const result = await service.update('id', { title: 'X' });
      expect(result.claim).toBeNull();
    });

    it('allows update to Finished when no high-severity damages', async () => {
      const doc = mockClaimDoc({ status: 'In Review' });
      claimRepo.findById.mockResolvedValue(doc);
      damageRepo.findByClaimId.mockResolvedValue([
        { id: 'd1', part: 'P', severity: 'low', imageUrl: 'u', price: 1, score: 5 },
      ]);
      const updated: ClaimDto = {
        id: doc._id.toString(), title: 'T', description: 'D', status: 'Finished', totalAmount: 1,
      };
      claimRepo.update.mockResolvedValue(updated);
      const service = new ClaimService(claimRepo, damageRepo);
      const result = await service.update(doc._id.toString(), { status: 'Finished' });
      expect(result.claim).toEqual(updated);
    });

    it('rejects Finished when high-severity damage and short description', async () => {
      const doc = mockClaimDoc({ description: 'short' });
      claimRepo.findById.mockResolvedValue(doc);
      damageRepo.findByClaimId.mockResolvedValue([
        { id: 'd1', part: 'P', severity: 'high', imageUrl: 'u', price: 1, score: 5 },
      ]);
      const service = new ClaimService(claimRepo, damageRepo);
      const result = await service.update(doc._id.toString(), { status: 'Finished' });
      expect(result.claim).toBeNull();
      expect(result.error).toContain('100 characters');
    });

    it('rejects Finished when high-severity and claim description is undefined (covers ?? "" branch)', async () => {
      const doc = mockClaimDoc({ description: 'short' });
      const docNoDesc = { ...doc, description: undefined } as unknown as IClaimDoc;
      claimRepo.findById.mockResolvedValue(docNoDesc);
      damageRepo.findByClaimId.mockResolvedValue([
        { id: 'd1', part: 'P', severity: 'high', imageUrl: 'u', price: 1, score: 5 },
      ]);
      const service = new ClaimService(claimRepo, damageRepo);
      const result = await service.update(doc._id.toString(), { status: 'Finished' });
      expect(result.claim).toBeNull();
      expect(result.error).toContain('100 characters');
    });

    it('allows Finished when high-severity but description > 100 chars', async () => {
      const longDesc = 'a'.repeat(101);
      const doc = mockClaimDoc({ description: longDesc });
      claimRepo.findById.mockResolvedValue(doc);
      damageRepo.findByClaimId.mockResolvedValue([
        { id: 'd1', part: 'P', severity: 'high', imageUrl: 'u', price: 1, score: 5 },
      ]);
      const updated: ClaimDto = {
        id: doc._id.toString(), title: 'T', description: longDesc, status: 'Finished', totalAmount: 1,
      };
      claimRepo.update.mockResolvedValue(updated);
      const service = new ClaimService(claimRepo, damageRepo);
      const result = await service.update(doc._id.toString(), { status: 'Finished' });
      expect(result.claim).toEqual(updated);
    });

    it('rejects Canceled when claim not Pending', async () => {
      const doc = mockClaimDoc({ status: 'In Review' });
      claimRepo.findById.mockResolvedValue(doc);
      const service = new ClaimService(claimRepo, damageRepo);
      const result = await service.update(doc._id.toString(), { status: 'Canceled' });
      expect(result.claim).toBeNull();
      expect(result.error).toContain('Canceled');
    });

    it('allows Canceled from Pending', async () => {
      const doc = mockClaimDoc({ status: 'Pending' });
      claimRepo.findById.mockResolvedValue(doc);
      const updated: ClaimDto = {
        id: doc._id.toString(), title: 'T', description: 'D', status: 'Canceled', totalAmount: 0,
      };
      claimRepo.update.mockResolvedValue(updated);
      const service = new ClaimService(claimRepo, damageRepo);
      const result = await service.update(doc._id.toString(), { status: 'Canceled' });
      expect(result.claim).toEqual(updated);
    });
  });

  describe('delete', () => {
    it('returns true when deleted', async () => {
      claimRepo.delete.mockResolvedValue(true);
      const service = new ClaimService(claimRepo, damageRepo);
      await expect(service.delete('id')).resolves.toBe(true);
    });

    it('returns false when not found', async () => {
      claimRepo.delete.mockResolvedValue(false);
      const service = new ClaimService(claimRepo, damageRepo);
      await expect(service.delete('id')).resolves.toBe(false);
    });
  });
});
