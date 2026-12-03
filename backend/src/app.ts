import express, { Request, Response, NextFunction } from 'express';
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

// Middleware — Render ready: allow all origins
app.use(cors({
  origin: (origin: any, cb: any) => {
    cb(null, true);
  },
  credentials: true,
}));
app.use(compression({
  threshold: 0,
}));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// Logging
app.use((req: Request, _res: Response, next: NextFunction) => {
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
app.get('/api/corridors', (req: Request, res: Response) => {
  import('./services/monsoonRiskService.js').then(({ getAllCorridors }) => {
    const corridors = getAllCorridors();
    const unique = new Map<string, typeof corridors[0]>();
    corridors.forEach((c: any) => {
      const key = [c.originIslandId, c.destinationIslandId].sort().join('-');
      if (!unique.has(key)) unique.set(key, c);
    });
    res.json({ corridors, uniqueCorridors: Array.from(unique.values()), count: corridors.length });
  });
});
app.use('/api/sync', syncRouter);

// Serve frontend static if built — Render single-service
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
  app.get('*', (req: Request, res: Response, next: NextFunction) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(frontendDistPath as string, 'index.html'));
  });
} else {
  app.get('/', (_req: Request, res: Response) => {
    res.json({
      name: 'Vespera Grid National OS',
      version: '1.0.0',
      archipelago: 'Republic of Vespera – 3 Timezones – 6 Islands',
      note: 'Frontend dist not found — run cd frontend && npm run build',
      endpoints: [
        'GET /api/health',
        'GET /api/islands',
        'GET /api/ledger',
        'POST /api/ledger/harvest',
        'GET /api/corridors',
        'GET /api/dispatches',
        'POST /api/dispatches',
        'POST /api/sync/batch',
      ],
    });
  });
}

app.use(errorHandler);

export default app;
