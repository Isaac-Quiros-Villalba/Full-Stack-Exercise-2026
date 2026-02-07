import { connect } from './db/connect';
import { app } from './app';
import { config } from './config';

const port = config.port;

async function bootstrap(): Promise<void> {
  await connect(config.mongoUri);
  app.listen(port, () => {
    console.log(`Claims API listening at http://localhost:${port}/api`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
