import express from 'express';
import request from 'supertest';
import { createClaimsRouter } from './claims.routes';
import type { ClaimService } from '../services/ClaimService';

describe('createClaimsRouter', () => {
  function createApp(claimService: ClaimService) {
    const app = express();
    app.use(express.json());
    app.use('/api/claims', createClaimsRouter(claimService));
    return app;
  }

  describe('PATCH /api/claims/:claimId', () => {
    it('returns 404 when update returns error without Canceled or Description (covers ternary 404 branch)', async () => {
      const claimService = {
        list: jest.fn(),
        getById: jest.fn(),
        create: jest.fn(),
        update: jest.fn().mockResolvedValue({ claim: null, error: 'Not found' }),
        delete: jest.fn(),
      } as unknown as ClaimService;
      const app = createApp(claimService);
      const res = await request(app)
        .patch('/api/claims/507f1f77bcf86cd799439011')
        .send({ title: 'Updated' });
      expect(res.status).toBe(404);
      expect(res.body.message).toBe('Not found');
    });
  });
});
