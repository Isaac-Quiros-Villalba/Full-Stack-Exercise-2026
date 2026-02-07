import mongoose from 'mongoose';
import { ClaimRepository } from './ClaimRepository';
import type { IClaimDoc } from '../models/Claim.model';
import type { IDamageDoc } from '../models/Damage.model';

function createMockClaimModel() {
  const exec = jest.fn();
  const lean = jest.fn().mockReturnValue({ exec });
  const find = jest.fn().mockReturnValue({ lean });
  const findById = jest.fn().mockReturnValue({ exec: jest.fn() });
  const create = jest.fn();
  const findByIdAndUpdate = jest.fn().mockReturnValue({ exec: jest.fn() });
  const deleteOne = jest.fn().mockReturnValue({ exec: jest.fn() });
  return {
    find,
    findById,
    create,
    findByIdAndUpdate,
    deleteOne,
    _exec: exec,
    _lean: lean,
    _findByIdExec: findById,
    _create: create,
    _findByIdAndUpdateExec: findByIdAndUpdate,
    _deleteOneExec: deleteOne,
  };
}

function createMockDamageModel() {
  const exec = jest.fn();
  const aggregate = jest.fn().mockReturnValue({ exec });
  return { aggregate, _exec: exec };
}

describe('ClaimRepository', () => {
  let claimModel: ReturnType<typeof createMockClaimModel>;
  let damageModel: ReturnType<typeof createMockDamageModel>;
  let repo: ClaimRepository;

  const validId = new mongoose.Types.ObjectId().toString();
  const claimDoc = {
    _id: new mongoose.Types.ObjectId(),
    title: 'T',
    description: 'D',
    status: 'Pending',
  } as IClaimDoc;

  beforeEach(() => {
    claimModel = createMockClaimModel();
    damageModel = createMockDamageModel();
    repo = new ClaimRepository(
      claimModel as any,
      damageModel as any
    );
  });

  describe('findAll', () => {
    it('returns empty when no claims', async () => {
      claimModel._exec.mockResolvedValue([]);
      damageModel._exec.mockResolvedValue([]);
      const result = await repo.findAll();
      expect(result).toEqual([]);
    });

    it('returns claims with totalAmount from damages', async () => {
      claimModel._exec.mockResolvedValue([{ _id: claimDoc._id, title: 'T', description: 'D', status: 'Pending' }]);
      damageModel._exec.mockResolvedValue([{ total: 15 }]);
      const result = await repo.findAll();
      expect(result).toHaveLength(1);
      expect(result[0].totalAmount).toBe(15);
    });

    it('filters by status when provided', async () => {
      claimModel._exec.mockResolvedValue([]);
      await repo.findAll('Finished');
      expect(claimModel.find).toHaveBeenCalledWith({ status: 'Finished' });
    });
  });

  describe('findById', () => {
    it('returns null for invalid id', async () => {
      await expect(repo.findById('invalid')).resolves.toBeNull();
      expect(claimModel.findById).not.toHaveBeenCalled();
    });

    it('returns doc when found', async () => {
      const exec = jest.fn().mockResolvedValue(claimDoc);
      (claimModel.findById as jest.Mock).mockReturnValue({ exec });
      const result = await repo.findById(validId);
      expect(result).toEqual(claimDoc);
    });
  });

  describe('create', () => {
    it('creates and returns dto with totalAmount 0', async () => {
      claimModel._create.mockResolvedValue(claimDoc);
      const result = await repo.create({ title: 'T', description: 'D' });
      expect(result.id).toBe(claimDoc._id.toString());
      expect(result.totalAmount).toBe(0);
    });
  });

  describe('update', () => {
    it('returns null for invalid id', async () => {
      await expect(repo.update('invalid', { title: 'X' })).resolves.toBeNull();
    });

    it('returns null when findByIdAndUpdate returns null', async () => {
      const exec = jest.fn().mockResolvedValue(null);
      (claimModel.findByIdAndUpdate as jest.Mock).mockReturnValue({ exec });
      const result = await repo.update(validId, { title: 'X' });
      expect(result).toBeNull();
    });

    it('returns updated dto with computed total', async () => {
      const exec = jest.fn().mockResolvedValue({ ...claimDoc, title: 'X' });
      (claimModel.findByIdAndUpdate as jest.Mock).mockReturnValue({ exec });
      damageModel._exec.mockResolvedValue([{ total: 99 }]);
      const result = await repo.update(validId, { title: 'X' });
      expect(result).not.toBeNull();
      expect((result as any).totalAmount).toBe(99);
    });
  });

  describe('delete', () => {
    it('returns false for invalid id', async () => {
      await expect(repo.delete('invalid')).resolves.toBe(false);
    });

    it('returns true when deletedCount 1', async () => {
      const exec = jest.fn().mockResolvedValue({ deletedCount: 1 });
      (claimModel.deleteOne as jest.Mock).mockReturnValue({ exec });
      await expect(repo.delete(validId)).resolves.toBe(true);
    });
  });

  describe('computeTotalForClaim', () => {
    it('returns sum of damage prices', async () => {
      damageModel._exec.mockResolvedValue([{ total: 42 }]);
      const total = await repo.computeTotalForClaim(claimDoc._id);
      expect(total).toBe(42);
    });

    it('returns 0 when no damages', async () => {
      damageModel._exec.mockResolvedValue([]);
      const total = await repo.computeTotalForClaim(claimDoc._id);
      expect(total).toBe(0);
    });
  });
});
