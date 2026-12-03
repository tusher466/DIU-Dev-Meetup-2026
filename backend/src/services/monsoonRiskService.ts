import { db } from '../db/database.js';
import type { CorridorRisk, Corridor } from '../models/types.js';

export interface WeatherInput {
  windKnots: number;
  waveHeightM: number;
  rainfallMmHr: number;
}

export interface RiskResult {
  risk: CorridorRisk;
  reason?: string;
  nextSafeWindow?: string;
}

export function scoreCorridorRisk(weather: WeatherInput): RiskResult {
  const { windKnots, waveHeightM, rainfallMmHr } = weather;

  // LOCKED conditions
  if (windKnots > 35 || waveHeightM > 3.5 || rainfallMmHr > 25) {
    let reason = '';
    if (windKnots > 35) reason = `Gale winds ${windKnots}kt exceed 35kt limit`;
    else if (waveHeightM > 3.5) reason = `Swell ${waveHeightM}m exceeds 3.5m safe threshold`;
    else reason = `Monsoon deluge ${rainfallMmHr}mm/hr exceeds 25mm/hr`;
    const nextSafe = new Date(Date.now() + 1000 * 60 * 60 * (2 + Math.random() * 6)).toISOString();
    return { risk: 'LOCKED', reason, nextSafeWindow: nextSafe };
  }

  // CAUTION conditions
  if (windKnots > 20 || waveHeightM > 1.8 || rainfallMmHr > 8) {
    let reason = '';
    if (windKnots > 20) reason = `Moderate gale ${windKnots}kt – proceed with caution`;
    else if (waveHeightM > 1.8) reason = `Choppy seas ${waveHeightM}m – caution advised`;
    else reason = `Heavy monsoon ${rainfallMmHr}mm/hr – reduced visibility`;
    return { risk: 'CAUTION', reason };
  }

  return { risk: 'SAFE', reason: 'Conditions nominal' };
}

export function getAllCorridors(): Corridor[] {
  const islands = db.prepare('SELECT id FROM islands').all() as { id: string }[];

  // fetch current weather snapshot per island to average for corridor
  const weatherMap = new Map<string, { windKnots: number; waveHeightM: number; rainfallMmHr: number }>();
  const rows = db.prepare('SELECT id, wind_knots, wave_height_m, rainfall_mm_hr FROM islands').all() as any[];
  rows.forEach(r => weatherMap.set(r.id, { windKnots: r.wind_knots, waveHeightM: r.wave_height_m, rainfallMmHr: r.rainfall_mm_hr }));

  const corridors: Corridor[] = [];

  for (let i = 0; i < islands.length; i++) {
    for (let j = i + 1; j < islands.length; j++) {
      const a = islands[i].id;
      const b = islands[j].id;
      const wA = weatherMap.get(a)!;
      const wB = weatherMap.get(b)!;
      // Average worst case: max of two endpoints + small random sea factor
      const avgWeather = {
        windKnots: Math.max(wA.windKnots, wB.windKnots),
        waveHeightM: Math.max(wA.waveHeightM, wB.waveHeightM),
        rainfallMmHr: Math.max(wA.rainfallMmHr, wB.rainfallMmHr),
      };
      const riskResult = scoreCorridorRisk(avgWeather);

      // approximate distance using simple heuristic (mock NM)
      const distanceNm = 15 + Math.abs(a.charCodeAt(0) - b.charCodeAt(0)) * 12 + Math.random() * 10;

      corridors.push({
        id: `${a}-${b}`,
        originIslandId: a,
        destinationIslandId: b,
        distanceNm: Math.round(distanceNm * 10) / 10,
        risk: riskResult.risk,
        windKnots: avgWeather.windKnots,
        waveHeightM: avgWeather.waveHeightM,
        rainfallMmHr: avgWeather.rainfallMmHr,
        nextSafeWindow: riskResult.nextSafeWindow,
        reason: riskResult.reason,
      });

      // Bidirectional duplicate for convenience reversed
      corridors.push({
        id: `${b}-${a}`,
        originIslandId: b,
        destinationIslandId: a,
        distanceNm: Math.round(distanceNm * 10) / 10,
        risk: riskResult.risk,
        windKnots: avgWeather.windKnots,
        waveHeightM: avgWeather.waveHeightM,
        rainfallMmHr: avgWeather.rainfallMmHr,
        nextSafeWindow: riskResult.nextSafeWindow,
        reason: riskResult.reason,
      });
    }
  }

  // Deduplicate to keep only one direction sorted? Actually return both for dispatch convenience.
  // For map display we will filter unique pairs
  return corridors;
}

export function getCorridorByIslands(origin: string, destination: string): Corridor | null {
  const all = getAllCorridors();
  return all.find(c => c.originIslandId === origin && c.destinationIslandId === destination) || null;
}
