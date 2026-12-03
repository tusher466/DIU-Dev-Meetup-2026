import express from 'express';
import cors from 'cors';
import compression from 'compression';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { env } from './config/env.js';
import healthRouter from './routes/health.js';
import islandsRouter from './routes/islands.js';
import ledgerRouter from './routes/ledger.js';
import dispatchRouter from './routes/dispatch.js';
import syncRouter from './routes/sync.js';
import { errorHandler } from './middleware/errorHandler.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// Middleware — Render ready: allow all origins in production, credentials
app.use(cors({
  origin: (origin, cb) => {
    // Allow all origins for hackathon demo; in production you can restrict to env.CORS_ORIGIN
    cb(null, true);
  },
  credentials: true,
}));
app.use(compression({
  threshold: 0, // compress all for low-bandwidth monsoon simulation
}));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// Logging for ministry audit
app.use((req, _res, next) => {
  if (env.NODE_ENV !== 'test') {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.path} island=${(req.headers['x-vespera-island'] as string) || 'national'}`);
  }
  next();
});

// Routes
app.use('/api/health', healthRouter);
app.use('/api/islands', islandsRouter);
app.use('/api/ledger', ledgerRouter);
app.use('/api/dispatches', dispatchRouter);
// Dedicated corridor endpoint for /api/corridors
app.get('/api/corridors', (req, res) => {
  import('./services/monsoonRiskService.js').then(({ getAllCorridors }) => {
    const corridors = getAllCorridors();
    const unique = new Map<string, typeof corridors[0]>();
    corridors.forEach(c => {
      const key = [c.originIslandId, c.destinationIslandId].sort().join('-');
      if (!unique.has(key)) unique.set(key, c);
    });
    res.json({ corridors, uniqueCorridors: Array.from(unique.values()), count: corridors.length });
  });
});
app.use('/api/sync', syncRouter);

// Serve frontend static files if built — Render single-service deployment
const frontendDistCandidates = [
  path.resolve(__dirname, '../../frontend/dist'),
  path.resolve(__dirname, '../../../frontend/dist'),
  path.resolve(process.cwd(), '../frontend/dist'),
  path.resolve(process.cwd(), 'frontend/dist'),
];

let frontendDistPath: string | null = null;
for (const p of frontendDistCandidates) {
  if (fs.existsSync(p)) {
    frontendDistPath = p;
    break;
  }
}

if (frontendDistPath) {
  console.log(`[Vespera Grid] Serving frontend from ${frontendDistPath}`);
  app.use(express.static(frontendDistPath));
  // SPA fallback — serve index.html for non-API routes
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(frontendDistPath as string, 'index.html'));
  });
} else {
  // Root JSON when no frontend built (local dev without build)
  app.get('/', (_req, res) => {
    res.json({
      name: 'Vespera Grid National OS',
      subtitle: 'National Salt-Economy Ledger, Monsoon Maritime Dispatch & Resilient Infrastructure OS',
      version: '1.0.0',
      archipelago: 'Republic of Vespera – 3 Timezones – 6 Islands – Monsoon Resilient',
      frontend: frontendDistCandidates,
      note: 'Frontend dist not found — run `cd frontend && npm run build` to enable single-service mode. API is still available.',
      endpoints: [
        'GET /api/health',
        'GET /api/islands',
        'PATCH /api/islands/:id/weather',
        'GET /api/ledger',
        'POST /api/ledger/harvest',
        'POST /api/ledger/transfer',
        'GET /api/ledger/:id/verify',
        'GET /api/corridors',
        'GET /api/dispatches',
        'POST /api/dispatches',
        'POST /api/sync/batch',
        'GET /api/sync/logs',
      ],
    });
  });
}

app.use(errorHandler);

export default app;
