import express from 'express';
import { createContainer } from './container';
import { createClaimsRouter } from './routes/claims.routes';
import { createDamagesRouter } from './routes/damages.routes';

const app = express();
app.use(express.json());

// Health check for deployment/monitoring
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'claims-api' });
});

// DI container and OpenAPI-aligned routes
const container = createContainer();
app.use('/api/claims/:claimId/damages', createDamagesRouter(container.damageService));
app.use('/api/claims', createClaimsRouter(container.claimService));

export { app };
