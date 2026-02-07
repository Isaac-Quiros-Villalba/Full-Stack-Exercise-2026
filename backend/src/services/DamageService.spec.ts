import { DamageService } from './DamageService';
import type { ClaimRepository } from '../repositories/ClaimRepository';
import type { DamageRepository } from '../repositories/DamageRepository';
import type { DamageDto, DamageCreateDto, DamageUpdateDto } from '../types';
import type { IDamageDoc } from '../models/Damage.model';
import mongoose from 'mongoose';

function mockDamageDoc(overrides: Partial<IDamageDoc> = {}): IDamageDoc {
  return {
    _id: new mongoose.Types.ObjectId(),
    claimId: new mongoose.Types.ObjectId(),
    part: 'Part',
    severity: 'low',
    imageUrl: 'http://x',
    price: 10,
    score: 5,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  } as IDamageDoc;
}

describe('DamageService', () => {
  let damageRepo: jest.Mocked<DamageRepository>;
  let claimRepo: jest.Mocked<ClaimRepository>;

  beforeEach(() => {
    damageRepo = {
      findByClaimId: jest.fn(),
      findById: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    } as unknown as jest.Mocked<DamageRepository>;
    claimRepo = {
      findAll: jest.fn(),
      findById: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      computeTotalForClaim: jest.fn(),
    } as unknown as jest.Mocked<ClaimRepository>;
  });

  describe('listByClaimId', () => {
    it('returns damages from repository', async () => {
      const list: DamageDto[] = [
        { id: '1', part: 'P', severity: 'low', imageUrl: 'u', price: 5, score: 5 },
      ];
      damageRepo.findByClaimId.mockResolvedValue(list);
      const service = new DamageService(damageRepo, claimRepo);
      await expect(service.listByClaimId('claimId')).resolves.toEqual(list);
    });
  });

  describe('getById', () => {
    it('returns null when not found', async () => {
      damageRepo.findById.mockResolvedValue(null);
      const service = new DamageService(damageRepo, claimRepo);
      await expect(service.getById('c1', 'd1')).resolves.toBeNull();
    });

    it('returns damage dto when found', async () => {
      const doc = mockDamageDoc();
      damageRepo.findById.mockResolvedValue(doc);
      const service = new DamageService(damageRepo, claimRepo);
      const result = await service.getById('c1', doc._id.toString());
      expect(result).toEqual({
        id: doc._id.toString(),
        part: doc.part,
        severity: doc.severity,
        imageUrl: doc.imageUrl,
        price: doc.price,
        score: doc.score,
      });
    });
  });

  describe('create', () => {
    it('returns error when claim not found', async () => {
      claimRepo.findById.mockResolvedValue(null);
      const service = new DamageService(damageRepo, claimRepo);
      const result = await service.create('c1', {
        part: 'P', severity: 'low', imageUrl: 'u', price: 1,
      });
      expect(result.damage).toBeNull();
      expect(result.error).toBe('Claim not found');
    });

    it('returns error when claim not Pending', async () => {
      claimRepo.findById.mockResolvedValue({
        _id: new mongoose.Types.ObjectId(),
        status: 'Finished',
      } as any);
      const service = new DamageService(damageRepo, claimRepo);
      const result = await service.create('c1', {
        part: 'P', severity: 'low', imageUrl: 'u', price: 1,
      });
      expect(result.damage).toBeNull();
      expect(result.error).toContain('Pending');
    });

    it('creates damage when claim is Pending', async () => {
      claimRepo.findById.mockResolvedValue({
        _id: new mongoose.Types.ObjectId(),
        status: 'Pending',
      } as any);
      const dto: DamageDto = {
        id: 'd1', part: 'P', severity: 'mid', imageUrl: 'u', price: 20, score: 7,
      };
      damageRepo.create.mockResolvedValue(dto);
      const service = new DamageService(damageRepo, claimRepo);
      const data: DamageCreateDto = { part: 'P', severity: 'mid', imageUrl: 'u', price: 20 };
      const result = await service.create('c1', data);
      expect(result.damage).toEqual(dto);
      expect(result.error).toBeUndefined();
    });
  });

  describe('update', () => {
    it('returns error when claim not Pending', async () => {
      claimRepo.findById.mockResolvedValue({
        _id: new mongoose.Types.ObjectId(),
        status: 'In Review',
      } as any);
      const service = new DamageService(damageRepo, claimRepo);
      const result = await service.update('c1', 'd1', { price: 30 });
      expect(result.damage).toBeNull();
      expect(result.error).toContain('Pending');
    });

    it('returns not found when repo returns null', async () => {
      claimRepo.findById.mockResolvedValue({ status: 'Pending' } as any);
      damageRepo.update.mockResolvedValue(null);
      const service = new DamageService(damageRepo, claimRepo);
      const result = await service.update('c1', 'd1', { price: 30 });
      expect(result.damage).toBeNull();
      expect(result.error).toBe('Not found');
    });

    it('updates when claim Pending', async () => {
      claimRepo.findById.mockResolvedValue({ status: 'Pending' } as any);
      const dto: DamageDto = {
        id: 'd1', part: 'P', severity: 'high', imageUrl: 'u', price: 30, score: 8,
      };
      damageRepo.update.mockResolvedValue(dto);
      const service = new DamageService(damageRepo, claimRepo);
      const result = await service.update('c1', 'd1', { price: 30 });
      expect(result.damage).toEqual(dto);
    });
  });

  describe('delete', () => {
    it('returns error when claim not Pending', async () => {
      claimRepo.findById.mockResolvedValue({ status: 'Finished' } as any);
      const service = new DamageService(damageRepo, claimRepo);
      const result = await service.delete('c1', 'd1');
      expect(result.deleted).toBe(false);
      expect(result.error).toContain('Pending');
    });

    it('returns deleted true when repo deletes', async () => {
      claimRepo.findById.mockResolvedValue({ status: 'Pending' } as any);
      damageRepo.delete.mockResolvedValue(true);
      const service = new DamageService(damageRepo, claimRepo);
      const result = await service.delete('c1', 'd1');
      expect(result.deleted).toBe(true);
    });
  });
});
