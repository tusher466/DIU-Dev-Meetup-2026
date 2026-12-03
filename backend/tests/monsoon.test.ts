import { describe, it, expect } from 'vitest';
import { scoreCorridorRisk } from '../src/services/monsoonRiskService.js';

describe('Monsoon Risk Service', () => {
  it('scores SAFE under nominal conditions', () => {
    const result = scoreCorridorRisk({ windKnots: 10, waveHeightM: 1.0, rainfallMmHr: 2 });
    expect(result.risk).toBe('SAFE');
  });

  it('scores CAUTION for moderate conditions', () => {
    const r1 = scoreCorridorRisk({ windKnots: 22, waveHeightM: 1.0, rainfallMmHr: 2 });
    expect(r1.risk).toBe('CAUTION');

    const r2 = scoreCorridorRisk({ windKnots: 10, waveHeightM: 2.0, rainfallMmHr: 2 });
    expect(r2.risk).toBe('CAUTION');

    const r3 = scoreCorridorRisk({ windKnots: 10, waveHeightM: 1.0, rainfallMmHr: 10 });
    expect(r3.risk).toBe('CAUTION');
  });

  it('scores LOCKED for storm conditions', () => {
    const windLocked = scoreCorridorRisk({ windKnots: 36, waveHeightM: 1.0, rainfallMmHr: 2 });
    expect(windLocked.risk).toBe('LOCKED');
    expect(windLocked.reason).toContain('Gale winds');
    expect(windLocked.nextSafeWindow).toBeDefined();

    const waveLocked = scoreCorridorRisk({ windKnots: 10, waveHeightM: 4.0, rainfallMmHr: 2 });
    expect(waveLocked.risk).toBe('LOCKED');
    expect(waveLocked.reason).toContain('Swell');

    const rainLocked = scoreCorridorRisk({ windKnots: 10, waveHeightM: 1.0, rainfallMmHr: 30 });
    expect(rainLocked.risk).toBe('LOCKED');
    expect(rainLocked.reason).toContain('Monsoon deluge');
  });

  it('LOCKED reason provides actionable info', () => {
    const result = scoreCorridorRisk({ windKnots: 45, waveHeightM: 5, rainfallMmHr: 30 });
    expect(result.risk).toBe('LOCKED');
    expect(result.nextSafeWindow).toBeDefined();
    expect(new Date(result.nextSafeWindow!).getTime()).toBeGreaterThan(Date.now());
  });

  it('threshold edge cases', () => {
    // Exactly at boundary should be SAFE/CAUTION not LOCKED
    const at35 = scoreCorridorRisk({ windKnots: 35, waveHeightM: 3.5, rainfallMmHr: 25 });
    // 35 is not >35 so should not be LOCKED for wind, but wave 3.5 not >3.5, rain 25 not >25, so CAUTION due to >20 etc
    expect(at35.risk).not.toBe('LOCKED');
  });
});
