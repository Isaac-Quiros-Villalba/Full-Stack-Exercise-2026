import { Router, Request, Response } from 'express';
import type { DamageService } from '../services/DamageService';
import { SEVERITIES } from '../types';

function createDamagesRouter(damageService: DamageService): Router {
  const router = Router({ mergeParams: true });

  // GET /api/claims/:claimId/damages
  router.get('/', async (req: Request, res: Response) => {
    const claimId = req.params.claimId;
    const damages = await damageService.listByClaimId(claimId);
    res.json(damages);
  });

  // POST /api/claims/:claimId/damages
  router.post('/', async (req: Request, res: Response) => {
    const claimId = req.params.claimId;
    const body = req.body as {
      part?: string;
      severity?: string;
      imageUrl?: string;
      price?: number;
      score?: number;
    };
    if (!body.part || typeof body.part !== 'string' || body.part.trim().length === 0) {
      return res.status(400).json({ message: 'part is required and must be non-empty' });
    }
    if (!body.severity || !SEVERITIES.includes(body.severity as typeof SEVERITIES[number])) {
      return res.status(400).json({ message: 'severity is required and must be low, mid, or high' });
    }
    if (!body.imageUrl || typeof body.imageUrl !== 'string' || body.imageUrl.trim().length === 0) {
      return res.status(400).json({ message: 'imageUrl is required and must be non-empty' });
    }
    if (typeof body.price !== 'number' || body.price < 0) {
      return res.status(400).json({ message: 'price is required and must be a non-negative number' });
    }
    const score = body.score != null ? Number(body.score) : 5;
    if (score < 1 || score > 10 || !Number.isInteger(score)) {
      return res.status(400).json({ message: 'score must be an integer between 1 and 10' });
    }
    const result = await damageService.create(claimId, {
      part: body.part.trim(),
      severity: body.severity as typeof SEVERITIES[number],
      imageUrl: body.imageUrl.trim(),
      price: body.price,
      score,
    });
    if (result.error) {
      const code = result.error === 'Claim not found' ? 404 : 409;
      return res.status(code).json({ message: result.error });
    }
    res.status(201).json(result.damage);
  });

  // GET /api/claims/:claimId/damages/:damageId
  router.get('/:damageId', async (req: Request, res: Response) => {
    const damage = await damageService.getById(req.params.claimId, req.params.damageId);
    if (!damage) return res.status(404).json({ message: 'Damage not found' });
    res.json(damage);
  });

  // PATCH /api/claims/:claimId/damages/:damageId
  router.patch('/:damageId', async (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const allowed = ['part', 'severity', 'imageUrl', 'price', 'score'];
    const data = Object.fromEntries(
      Object.entries(body).filter(([k, v]) => allowed.includes(k) && v !== undefined)
    ) as Parameters<DamageService['update']>[2];
    if (Object.keys(data).length === 0) {
      return res.status(400).json({ message: 'At least one field is required' });
    }
    const result = await damageService.update(
      req.params.claimId,
      req.params.damageId,
      data
    );
    if (result.error) {
      const code = result.error === 'Not found' ? 404 : 409;
      return res.status(code).json({ message: result.error });
    }
    res.json(result.damage);
  });

  // DELETE /api/claims/:claimId/damages/:damageId
  router.delete('/:damageId', async (req: Request, res: Response) => {
    const result = await damageService.delete(req.params.claimId, req.params.damageId);
    if (result.error) {
      const code = result.error === 'Claim not found' ? 404 : 409;
      return res.status(code).json({ message: result.error });
    }
    if (!result.deleted) return res.status(404).json({ message: 'Damage not found' });
    res.status(204).send();
  });

  return router;
}

export { createDamagesRouter };
