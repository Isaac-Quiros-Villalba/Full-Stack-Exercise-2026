import express from 'express';
import request from 'supertest';
import { createDamagesRouter } from './damages.routes';
import type { DamageService } from '../services/DamageService';

describe('createDamagesRouter', () => {
  function createApp(damageService: DamageService) {
    const app = express();
    app.use(express.json());
    app.use('/api/claims/:claimId/damages', createDamagesRouter(damageService));
    return app;
  }

  describe('PATCH /api/claims/:claimId/damages/:damageId', () => {
    it('returns 404 when update returns error "Not found" (covers 404 branch)', async () => {
      const damageService = {
        listByClaimId: jest.fn(),
        getById: jest.fn(),
        create: jest.fn(),
        update: jest.fn().mockResolvedValue({ damage: null, error: 'Not found' }),
        delete: jest.fn(),
      } as unknown as DamageService;
      const app = createApp(damageService);
      const res = await request(app)
        .patch('/api/claims/507f1f77bcf86cd799439011/damages/507f1f77bcf86cd799439012')
        .send({ price: 10 });
      expect(res.status).toBe(404);
      expect(res.body.message).toBe('Not found');
    });

    it('returns 409 when update returns error other than Not found (e.g. Claim not found)', async () => {
      const damageService = {
        listByClaimId: jest.fn(),
        getById: jest.fn(),
        create: jest.fn(),
        update: jest.fn().mockResolvedValue({ damage: null, error: 'Claim not found' }),
        delete: jest.fn(),
      } as unknown as DamageService;
      const app = createApp(damageService);
      const res = await request(app)
        .patch('/api/claims/507f1f77bcf86cd799439011/damages/507f1f77bcf86cd799439012')
        .send({ price: 10 });
      expect(res.status).toBe(409);
      expect(res.body.message).toBe('Claim not found');
    });
  });

  describe('DELETE /api/claims/:claimId/damages/:damageId', () => {
    it('returns 404 when delete returns error "Claim not found" (covers 404 branch)', async () => {
      const damageService = {
        listByClaimId: jest.fn(),
        getById: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn().mockResolvedValue({ deleted: false, error: 'Claim not found' }),
      } as unknown as DamageService;
      const app = createApp(damageService);
      const res = await request(app)
        .delete('/api/claims/507f1f77bcf86cd799439011/damages/507f1f77bcf86cd799439012');
      expect(res.status).toBe(404);
      expect(res.body.message).toBe('Claim not found');
    });
  });
});
