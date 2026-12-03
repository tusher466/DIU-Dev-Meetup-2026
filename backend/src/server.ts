import app from './app.js';
import { env } from './config/env.js';
import { initSchema } from './db/database.js';

initSchema();

// Seed if needed
try {
  const { db } = await import('./db/database.js');
  const count = (db.prepare('SELECT COUNT(*) as c FROM islands').get() as any).c;
  if (count === 0) {
    console.log('Database empty, seeding Vespera archipelago...');
    await import('./db/seed.js');
  }
} catch (e) {
  console.warn('Seed check failed', e);
}

const PORT = env.PORT;

app.listen(PORT, () => {
  console.log(`\n🌊 Vespera Grid National OS running`);
  console.log(`   Port: ${PORT}`);
  console.log(`   Health: http://localhost:${PORT}/api/health`);
  console.log(`   DB: ${env.DB_PATH}`);
  console.log(`   CORS Origin: ${env.CORS_ORIGIN}`);
  console.log(`   Timezone coverage: VWT (UTC-1) | VCT (UTC+0) | VET (UTC+1)`);
  console.log(`   Monsoon resilience: Offline-first, Solar Low-Power, Compressed Sync <2KB\n`);
});
