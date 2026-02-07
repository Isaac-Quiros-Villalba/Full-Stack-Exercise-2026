import mongoose from 'mongoose';
import { DamageRepository } from './DamageRepository';
import type { IDamageDoc } from '../models/Damage.model';

function createMockDamageModel() {
  const exec = jest.fn();
  const lean = jest.fn().mockReturnValue({ exec });
  const find = jest.fn().mockReturnValue({ lean });
  const findOne = jest.fn().mockReturnValue({ exec: jest.fn() });
  const create = jest.fn();
  const findOneAndUpdate = jest.fn().mockReturnValue({ exec: jest.fn() });
  const deleteOne = jest.fn().mockReturnValue({ exec: jest.fn() });
  return {
    find,
    findOne,
    create,
    findOneAndUpdate,
    deleteOne,
    _exec: exec,
    _findOneExec: findOne,
    _create: create,
    _findOneAndUpdateExec: findOneAndUpdate,
    _deleteOneExec: deleteOne,
  };
}

describe('DamageRepository', () => {
  let damageModel: ReturnType<typeof createMockDamageModel>;
  let repo: DamageRepository;

  const claimId = new mongoose.Types.ObjectId().toString();
  const damageId = new mongoose.Types.ObjectId().toString();
  const damageDoc = {
    _id: new mongoose.Types.ObjectId(),
    claimId: new mongoose.Types.ObjectId(claimId),
    part: 'P',
    severity: 'high',
    imageUrl: 'http://x',
    price: 10,
    score: 8,
  } as IDamageDoc;

  beforeEach(() => {
    damageModel = createMockDamageModel();
    repo = new DamageRepository(damageModel as any);
  });

  describe('findByClaimId', () => {
    it('returns empty for invalid claimId', async () => {
      const result = await repo.findByClaimId('invalid');
      expect(result).toEqual([]);
    });

    it('returns damages from find.lean().exec()', async () => {
      damageModel._exec.mockResolvedValue([damageDoc]);
      const result = await repo.findByClaimId(claimId);
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe(damageDoc._id.toString());
      expect(result[0].price).toBe(10);
    });
  });

  describe('findById', () => {
    it('returns null for invalid ids', async () => {
      await expect(repo.findById('x', 'y')).resolves.toBeNull();
    });

    it('returns doc when found', async () => {
      const exec = jest.fn().mockResolvedValue(damageDoc);
      (damageModel.findOne as jest.Mock).mockReturnValue({ exec });
      const result = await repo.findById(claimId, damageId);
      expect(result).toEqual(damageDoc);
    });
  });

  describe('create', () => {
    it('creates and returns dto', async () => {
      damageModel._create.mockResolvedValue(damageDoc);
      const result = await repo.create(claimId, {
        part: 'P', severity: 'high', imageUrl: 'http://x', price: 10, score: 8,
      });
      expect(result.id).toBe(damageDoc._id.toString());
    });

    it('uses default score 5 when score not provided', async () => {
      const docWithoutScore = { ...damageDoc, score: 5 };
      damageModel._create.mockResolvedValue(docWithoutScore);
      const result = await repo.create(claimId, {
        part: 'P', severity: 'low', imageUrl: 'http://x', price: 1,
      });
      expect(result.score).toBe(5);
    });
  });

  describe('update', () => {
    it('returns null for invalid ids', async () => {
      await expect(repo.update('x', 'y', { price: 5 })).resolves.toBeNull();
    });

    it('returns null when findOneAndUpdate returns null', async () => {
      const exec = jest.fn().mockResolvedValue(null);
      (damageModel.findOneAndUpdate as jest.Mock).mockReturnValue({ exec });
      const result = await repo.update(claimId, damageId, { price: 20 });
      expect(result).toBeNull();
    });

    it('returns updated dto', async () => {
      const exec = jest.fn().mockResolvedValue({ ...damageDoc, price: 20 });
      (damageModel.findOneAndUpdate as jest.Mock).mockReturnValue({ exec });
      const result = await repo.update(claimId, damageId, { price: 20 });
      expect(result).not.toBeNull();
    });
  });

  describe('delete', () => {
    it('returns false for invalid ids', async () => {
      await expect(repo.delete('x', 'y')).resolves.toBe(false);
    });

    it('returns false when deletedCount is not 1', async () => {
      const exec = jest.fn().mockResolvedValue({ deletedCount: 0 });
      (damageModel.deleteOne as jest.Mock).mockReturnValue({ exec });
      await expect(repo.delete(claimId, damageId)).resolves.toBe(false);
    });

    it('returns true when deletedCount 1', async () => {
      const exec = jest.fn().mockResolvedValue({ deletedCount: 1 });
      (damageModel.deleteOne as jest.Mock).mockReturnValue({ exec });
      await expect(repo.delete(claimId, damageId)).resolves.toBe(true);
    });
  });
});
