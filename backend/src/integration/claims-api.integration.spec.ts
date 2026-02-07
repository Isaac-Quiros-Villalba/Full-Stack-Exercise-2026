/**
 * Integration tests: real MongoDB (in-memory), full HTTP API.
 * Validates that total amount calculation on the server matches the sum of its damages.
 */
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import type { Express } from 'express';

let memoryServer: MongoMemoryServer;
let app: Express;

beforeAll(async () => {
  memoryServer = await MongoMemoryServer.create();
  await mongoose.connect(memoryServer.getUri());
  const { app: appModule } = await import('../app');
  app = appModule;
}, 30000);

afterAll(async () => {
  await mongoose.disconnect();
  await memoryServer?.stop();
});

describe('Claims API integration', () => {
  describe('GET /api/health', () => {
    it('returns 200 and status ok', async () => {
      const res = await request(app).get('/api/health');
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ status: 'ok', service: 'claims-api' });
    });
  });

  describe('Claims CRUD', () => {
    it('POST /api/claims creates a claim', async () => {
      const res = await request(app)
        .post('/api/claims')
        .send({ title: 'Claim 1', description: 'Desc' });
      expect(res.status).toBe(201);
      expect(res.body.id).toBeDefined();
      expect(res.body.title).toBe('Claim 1');
      expect(res.body.status).toBe('Pending');
      expect(res.body.totalAmount).toBe(0);
    });

    it('POST /api/claims without title returns 400', async () => {
      const res = await request(app)
        .post('/api/claims')
        .send({ description: 'Only desc' });
      expect(res.status).toBe(400);
    });

    it('POST /api/claims without description returns 400', async () => {
      const res = await request(app)
        .post('/api/claims')
        .send({ title: 'No desc' });
      expect(res.status).toBe(400);
    });

    it('POST /api/claims with invalid status returns 400', async () => {
      const res = await request(app)
        .post('/api/claims')
        .send({ title: 'T', description: 'D', status: 'Invalid' });
      expect(res.status).toBe(400);
    });

    it('PATCH /api/claims/:id with empty body returns 400', async () => {
      const createRes = await request(app)
        .post('/api/claims')
        .send({ title: 'P', description: 'D' });
      const res = await request(app)
        .patch(`/api/claims/${createRes.body.id}`)
        .send({});
      expect(res.status).toBe(400);
    });

    it('PATCH /api/claims/:id for non-existent claim returns 404', async () => {
      const res = await request(app)
        .patch('/api/claims/000000000000000000000000')
        .send({ title: 'X' });
      expect(res.status).toBe(404);
    });

    it('DELETE /api/claims/:id for non-existent returns 404', async () => {
      const res = await request(app).delete('/api/claims/000000000000000000000000');
      expect(res.status).toBe(404);
    });

    it('GET /api/claims returns list', async () => {
      const res = await request(app).get('/api/claims');
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
    });

    it('GET /api/claims/:id returns 404 for invalid id', async () => {
      const res = await request(app).get('/api/claims/000000000000000000000000');
      expect(res.status).toBe(404);
    });

    it('GET /api/claims/:id returns claim with damages and totalAmount', async () => {
      const createRes = await request(app)
        .post('/api/claims')
        .send({ title: 'Detail', description: 'D' });
      const claimId = createRes.body.id;
      const res = await request(app).get(`/api/claims/${claimId}`);
      expect(res.status).toBe(200);
      expect(res.body.damages).toEqual([]);
      expect(res.body.totalAmount).toBe(0);
    });

    it('DELETE /api/claims/:id returns 204', async () => {
      const createRes = await request(app)
        .post('/api/claims')
        .send({ title: 'To delete', description: 'D' });
      const res = await request(app).delete(`/api/claims/${createRes.body.id}`);
      expect(res.status).toBe(204);
    });
  });

  describe('Total amount = sum of damage prices (integration requirement)', () => {
    it('server totalAmount matches sum of damage prices', async () => {
      const createClaim = await request(app)
        .post('/api/claims')
        .send({ title: 'Total Test', description: 'For total amount validation' });
      expect(createClaim.status).toBe(201);
      const claimId = createClaim.body.id;

      await request(app)
        .post(`/api/claims/${claimId}/damages`)
        .send({
          part: 'Part A',
          severity: 'low',
          imageUrl: 'http://example.com/a.jpg',
          price: 10,
          score: 5,
        });
      await request(app)
        .post(`/api/claims/${claimId}/damages`)
        .send({
          part: 'Part B',
          severity: 'mid',
          imageUrl: 'http://example.com/b.jpg',
          price: 25.5,
          score: 7,
        });

      const getClaim = await request(app).get(`/api/claims/${claimId}`);
      expect(getClaim.status).toBe(200);
      const claim = getClaim.body;
      expect(claim.damages).toHaveLength(2);
      const sumOfDamages = claim.damages.reduce((acc: number, d: { price: number }) => acc + d.price, 0);
      expect(claim.totalAmount).toBe(sumOfDamages);
      expect(claim.totalAmount).toBe(35.5);
    });
  });

  describe('Damages only when Pending', () => {
    it('PATCH claim to In Review then POST damage returns 409', async () => {
      const createClaim = await request(app)
        .post('/api/claims')
        .send({ title: 'Status Test', description: 'D' });
      const claimId = createClaim.body.id;
      await request(app)
        .patch(`/api/claims/${claimId}`)
        .send({ status: 'In Review' });

      const res = await request(app)
        .post(`/api/claims/${claimId}/damages`)
        .send({
          part: 'P',
          severity: 'low',
          imageUrl: 'http://x',
          price: 1,
        });
      expect(res.status).toBe(409);
    });
  });

  describe('Finished with high severity requires long description', () => {
    it('PATCH to Finished with high damage and short description returns 400', async () => {
      const createClaim = await request(app)
        .post('/api/claims')
        .send({ title: 'Finish Test', description: 'Short' });
      const claimId = createClaim.body.id;
      await request(app)
        .post(`/api/claims/${claimId}/damages`)
        .send({
          part: 'P',
          severity: 'high',
          imageUrl: 'http://x',
          price: 1,
        });

      const res = await request(app)
        .patch(`/api/claims/${claimId}`)
        .send({ status: 'Finished' });
      expect(res.status).toBe(400);
    });
  });

  describe('Damages routes', () => {
    it('GET /api/claims/:claimId/damages returns list of damages', async () => {
      const createClaim = await request(app)
        .post('/api/claims')
        .send({ title: 'List damages', description: 'D' });
      const claimId = createClaim.body.id;
      await request(app)
        .post(`/api/claims/${claimId}/damages`)
        .send({ part: 'P1', severity: 'low', imageUrl: 'http://a', price: 5 });
      const res = await request(app).get(`/api/claims/${claimId}/damages`);
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body).toHaveLength(1);
    });

    it('POST /api/claims/:id/damages without part returns 400', async () => {
      const createClaim = await request(app)
        .post('/api/claims')
        .send({ title: 'T', description: 'D' });
      const res = await request(app)
        .post(`/api/claims/${createClaim.body.id}/damages`)
        .send({ severity: 'low', imageUrl: 'http://x', price: 1 });
      expect(res.status).toBe(400);
    });

    it('POST /api/claims/:id/damages with invalid severity returns 400', async () => {
      const createClaim = await request(app)
        .post('/api/claims')
        .send({ title: 'T', description: 'D' });
      const res = await request(app)
        .post(`/api/claims/${createClaim.body.id}/damages`)
        .send({ part: 'P', severity: 'invalid', imageUrl: 'http://x', price: 1 });
      expect(res.status).toBe(400);
    });

    it('POST /api/claims/:id/damages without imageUrl returns 400', async () => {
      const createClaim = await request(app)
        .post('/api/claims')
        .send({ title: 'T', description: 'D' });
      const res = await request(app)
        .post(`/api/claims/${createClaim.body.id}/damages`)
        .send({ part: 'P', severity: 'low', price: 1 });
      expect(res.status).toBe(400);
    });

    it('POST /api/claims/:id/damages with invalid price returns 400', async () => {
      const createClaim = await request(app)
        .post('/api/claims')
        .send({ title: 'T', description: 'D' });
      const res = await request(app)
        .post(`/api/claims/${createClaim.body.id}/damages`)
        .send({ part: 'P', severity: 'low', imageUrl: 'http://x', price: -1 });
      expect(res.status).toBe(400);
    });

    it('POST /api/claims/:id/damages with invalid score returns 400', async () => {
      const createClaim = await request(app)
        .post('/api/claims')
        .send({ title: 'T', description: 'D' });
      const res = await request(app)
        .post(`/api/claims/${createClaim.body.id}/damages`)
        .send({ part: 'P', severity: 'low', imageUrl: 'http://x', price: 1, score: 0 });
      expect(res.status).toBe(400);
    });

    it('POST /api/claims/:id/damages for non-existent claim returns 404', async () => {
      const res = await request(app)
        .post('/api/claims/000000000000000000000000/damages')
        .send({ part: 'P', severity: 'low', imageUrl: 'http://x', price: 1 });
      expect(res.status).toBe(404);
    });

    it('GET /api/claims/:claimId/damages/:damageId returns damage', async () => {
      const createClaim = await request(app)
        .post('/api/claims')
        .send({ title: 'T', description: 'D' });
      const claimId = createClaim.body.id;
      const createDamage = await request(app)
        .post(`/api/claims/${claimId}/damages`)
        .send({ part: 'Part', severity: 'mid', imageUrl: 'http://x', price: 10 });
      const damageId = createDamage.body.id;
      const res = await request(app).get(`/api/claims/${claimId}/damages/${damageId}`);
      expect(res.status).toBe(200);
      expect(res.body.id).toBe(damageId);
      expect(res.body.price).toBe(10);
    });

    it('GET /api/claims/:claimId/damages/:damageId returns 404 for invalid damage', async () => {
      const createClaim = await request(app)
        .post('/api/claims')
        .send({ title: 'T', description: 'D' });
      const res = await request(app)
        .get(`/api/claims/${createClaim.body.id}/damages/000000000000000000000000`);
      expect(res.status).toBe(404);
    });

    it('PATCH /api/claims/:claimId/damages/:damageId updates damage', async () => {
      const createClaim = await request(app)
        .post('/api/claims')
        .send({ title: 'T', description: 'D' });
      const claimId = createClaim.body.id;
      const createDamage = await request(app)
        .post(`/api/claims/${claimId}/damages`)
        .send({ part: 'P', severity: 'low', imageUrl: 'http://x', price: 5 });
      const damageId = createDamage.body.id;
      const res = await request(app)
        .patch(`/api/claims/${claimId}/damages/${damageId}`)
        .send({ price: 15 });
      expect(res.status).toBe(200);
      expect(res.body.price).toBe(15);
    });

    it('PATCH /api/claims/:claimId/damages/:damageId with empty body returns 400', async () => {
      const createClaim = await request(app)
        .post('/api/claims')
        .send({ title: 'T', description: 'D' });
      const claimId = createClaim.body.id;
      const createDamage = await request(app)
        .post(`/api/claims/${claimId}/damages`)
        .send({ part: 'P', severity: 'low', imageUrl: 'http://x', price: 1 });
      const res = await request(app)
        .patch(`/api/claims/${claimId}/damages/${createDamage.body.id}`)
        .send({});
      expect(res.status).toBe(400);
    });

    it('PATCH /api/claims/:claimId/damages/:damageId for non-existent damage returns 404', async () => {
      const createClaim = await request(app)
        .post('/api/claims')
        .send({ title: 'T', description: 'D' });
      const res = await request(app)
        .patch(`/api/claims/${createClaim.body.id}/damages/000000000000000000000000`)
        .send({ price: 1 });
      expect(res.status).toBe(404);
    });

    it('PATCH damage when claim not Pending returns 409', async () => {
      const createClaim = await request(app)
        .post('/api/claims')
        .send({ title: 'T', description: 'D' });
      const claimId = createClaim.body.id;
      const createDamage = await request(app)
        .post(`/api/claims/${claimId}/damages`)
        .send({ part: 'P', severity: 'low', imageUrl: 'http://x', price: 1 });
      await request(app).patch(`/api/claims/${claimId}`).send({ status: 'In Review' });
      const res = await request(app)
        .patch(`/api/claims/${claimId}/damages/${createDamage.body.id}`)
        .send({ price: 2 });
      expect(res.status).toBe(409);
    });

    it('DELETE /api/claims/:claimId/damages/:damageId returns 204', async () => {
      const createClaim = await request(app)
        .post('/api/claims')
        .send({ title: 'T', description: 'D' });
      const claimId = createClaim.body.id;
      const createDamage = await request(app)
        .post(`/api/claims/${claimId}/damages`)
        .send({ part: 'P', severity: 'low', imageUrl: 'http://x', price: 1 });
      const res = await request(app)
        .delete(`/api/claims/${claimId}/damages/${createDamage.body.id}`);
      expect(res.status).toBe(204);
    });

    it('DELETE /api/claims/:claimId/damages/:damageId for non-existent damage returns 404', async () => {
      const createClaim = await request(app)
        .post('/api/claims')
        .send({ title: 'T', description: 'D' });
      const res = await request(app)
        .delete(`/api/claims/${createClaim.body.id}/damages/000000000000000000000000`);
      expect(res.status).toBe(404);
    });

    it('DELETE damage when claim not Pending returns 409', async () => {
      const createClaim = await request(app)
        .post('/api/claims')
        .send({ title: 'T', description: 'D' });
      const claimId = createClaim.body.id;
      const createDamage = await request(app)
        .post(`/api/claims/${claimId}/damages`)
        .send({ part: 'P', severity: 'low', imageUrl: 'http://x', price: 1 });
      await request(app).patch(`/api/claims/${claimId}`).send({ status: 'In Review' });
      const res = await request(app)
        .delete(`/api/claims/${claimId}/damages/${createDamage.body.id}`);
      expect(res.status).toBe(409);
    });

    it('DELETE /api/claims/:claimId/damages/:damageId when claim not found returns 404', async () => {
      const res = await request(app)
        .delete('/api/claims/000000000000000000000000/damages/000000000000000000000000');
      expect(res.status).toBe(404);
      expect(res.body.message).toBe('Claim not found');
    });
  });
});
