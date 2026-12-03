import { Router } from 'express';
import { db } from '../db/database.js';

const router = Router();

router.get('/', (_req, res) => {
  const islandsCount = (db.prepare('SELECT COUNT(*) as c FROM islands').get() as any).c;
  const ledgerCount = (db.prepare('SELECT COUNT(*) as c FROM ledger').get() as any).c;
  res.json({
    status: 'ok',
    service: 'vespera-grid national OS',
    timestampUtc: new Date().toISOString(),
    monsoonSeasonDay: Math.floor((Date.now() - new Date(new Date().getFullYear(), 3, 1).getTime()) / (1000 * 60 * 60 * 24)) + 1,
    stats: {
      islands: islandsCount,
      ledgerEntries: ledgerCount,
    },
  });
});

export default router;
