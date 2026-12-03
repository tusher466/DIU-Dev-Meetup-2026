import { Router } from 'express';
import { db } from '../db/database.js';
import { z } from 'zod';
import { validateBody } from '../middleware/validate.js';

const router = Router();

router.get('/', (_req, res) => {
  const rows = db.prepare('SELECT * FROM islands ORDER BY timezone_offset ASC, name ASC').all() as any[];
  const islands = rows.map(r => ({
    id: r.id,
    name: r.name,
    timezone: r.timezone,
    timezoneOffset: r.timezone_offset,
    coordinates: { lat: r.lat, lng: r.lng },
    batteryPercent: r.battery_percent,
    saltInventoryVSL: r.salt_inventory_vsl,
    weather: {
      windKnots: r.wind_knots,
      waveHeightM: r.wave_height_m,
      rainfallMmHr: r.rainfall_mm_hr,
      lastUpdated: r.weather_updated,
    },
    population: r.population,
    role: r.role,
  }));
  res.json({ islands });
});

const weatherPatchSchema = z.object({
  windKnots: z.number().min(0).max(80),
  waveHeightM: z.number().min(0).max(12),
  rainfallMmHr: z.number().min(0).max(60),
});

router.patch('/:id/weather', validateBody(weatherPatchSchema), (req, res) => {
  const { id } = req.params;
  const { windKnots, waveHeightM, rainfallMmHr } = req.body;
  const existing = db.prepare('SELECT id FROM islands WHERE id = ?').get(id) as any;
  if (!existing) {
    return res.status(404).json({ error: 'Island not found' });
  }
  db.prepare(`
    UPDATE islands SET wind_knots = ?, wave_height_m = ?, rainfall_mm_hr = ?, weather_updated = ?
    WHERE id = ?
  `).run(windKnots, waveHeightM, rainfallMmHr, new Date().toISOString(), id);

  const updated = db.prepare('SELECT * FROM islands WHERE id = ?').get(id) as any;
  res.json({
    id: updated.id,
    name: updated.name,
    timezone: updated.timezone,
    timezoneOffset: updated.timezone_offset,
    weather: {
      windKnots: updated.wind_knots,
      waveHeightM: updated.wave_height_m,
      rainfallMmHr: updated.rainfall_mm_hr,
      lastUpdated: updated.weather_updated,
    },
  });
});

export default router;
