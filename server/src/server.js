import { createApp } from './app.js';
import { connectDatabase, getStorageMode } from './config/db.js';
import { env } from './config/env.js';
import { SEED_PRODUCTS } from './data/seedData.js';
import { store } from './data/store.js';

async function bootstrap() {
  await connectDatabase();

  // In local demo mode, ensure curated demo products exist on first run
  if (getStorageMode() === 'local-demo') {
    const existing = await store.listProducts({ includeInactive: true, limit: 1 });
    if (existing.pagination.total === 0) {
      const inserted = await store.seedProducts(SEED_PRODUCTS);
      console.log(`[seed] Auto-seeded ${inserted} demo products for local demo mode`);
    }
  }

  const app = createApp();
  app.listen(env.port, () => {
    console.log(
      `[server] ShopNest listening on http://localhost:${env.port} (${env.nodeEnv}, storage: ${getStorageMode()})`
    );
  });
}

bootstrap().catch((err) => {
  console.error('[server] Failed to start:', err);
  process.exit(1);
});
