import { Router, Request, Response } from 'express';
import type { ClaimService } from '../services/ClaimService';
import { CLAIM_STATUSES } from '../types';

function createClaimsRouter(claimService: ClaimService): Router {
  const router = Router();

  // GET /api/claims?status=...
  router.get('/', async (req: Request, res: Response) => {
    const status = req.query.status as string | undefined;
    const claims = await claimService.list(status);
    res.json(claims);
  });

  // POST /api/claims
  router.post('/', async (req: Request, res: Response) => {
    const body = req.body as { title?: string; description?: string; status?: string };
    if (!body.title || typeof body.title !== 'string' || body.title.trim().length === 0) {
      return res.status(400).json({ message: 'title is required and must be non-empty' });
    }
    if (!body.description || typeof body.description !== 'string') {
      return res.status(400).json({ message: 'description is required' });
    }
    if (body.status != null && !CLAIM_STATUSES.includes(body.status as typeof CLAIM_STATUSES[number])) {
      return res.status(400).json({ message: 'invalid status' });
    }
    const claim = await claimService.create({
      title: body.title.trim(),
      description: body.description,
      status: body.status as typeof CLAIM_STATUSES[number] | undefined,
    });
    res.status(201).json(claim);
  });

  // GET /api/claims/:claimId
  router.get('/:claimId', async (req: Request, res: Response) => {
    const claim = await claimService.getById(req.params.claimId);
    if (!claim) return res.status(404).json({ message: 'Claim not found' });
    res.json(claim);
  });

  // PATCH /api/claims/:claimId
  router.patch('/:claimId', async (req: Request, res: Response) => {
    const body = req.body as { title?: string; description?: string; status?: string };
    if (Object.keys(body).length === 0) {
      return res.status(400).json({ message: 'At least one field is required' });
    }
    const result = await claimService.update(req.params.claimId, {
      title: body.title,
      description: body.description,
      status: body.status as typeof CLAIM_STATUSES[number] | undefined,
    });
    if (result.error) {
      const code = result.error.includes('Canceled') || result.error.includes('Description')
        ? 400
        : 404;
      return res.status(code).json({ message: result.error });
    }
    if (!result.claim) return res.status(404).json({ message: 'Claim not found' });
    res.json(result.claim);
  });

  // DELETE /api/claims/:claimId
  router.delete('/:claimId', async (req: Request, res: Response) => {
    const deleted = await claimService.delete(req.params.claimId);
    if (!deleted) return res.status(404).json({ message: 'Claim not found' });
    res.status(204).send();
  });

  return router;
}

export { createClaimsRouter };
