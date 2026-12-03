import { TimezoneCode } from '../types';

export const TZ_OFFSETS: Record<TimezoneCode, number> = {
  VWT: -1,
  VCT: 0,
  VET: 1,
};

export function formatInTimezone(utcIso: string, tz: TimezoneCode): string {
  const date = new Date(utcIso);
  const offset = TZ_OFFSETS[tz];
  const shifted = new Date(date.getTime() + offset * 3600000);
  // Use UTC methods for shifted time to avoid local TZ pollution
  return `${shifted.getUTCFullYear()}-${String(shifted.getUTCMonth()+1).padStart(2,'0')}-${String(shifted.getUTCDate()).padStart(2,'0')} ${String(shifted.getUTCHours()).padStart(2,'0')}:${String(shifted.getUTCMinutes()).padStart(2,'0')}:${String(shifted.getUTCSeconds()).padStart(2,'0')} ${tz}`;
}

export function formatDualTime(utcIso: string, tz: TimezoneCode): { utc: string; local: string } {
  const utcDate = new Date(utcIso);
  const utcStr = utcDate.toISOString().replace('T',' ').slice(0,19) + ' UTC';
  return {
    utc: utcStr,
    local: formatInTimezone(utcIso, tz),
  };
}

export function liveTimes() {
  const now = new Date();
  const baseUTC = now.getTime();
  const fmt = (offset: number) => {
    const d = new Date(baseUTC + offset*3600000);
    return `${String(d.getUTCHours()).padStart(2,'0')}:${String(d.getUTCMinutes()).padStart(2,'0')}:${String(d.getUTCSeconds()).padStart(2,'0')}`;
  };
  return {
    VWT: { label: 'VWT UTC-1', time: fmt(-1), offset: -1 },
    VCT: { label: 'VCT UTC+0', time: fmt(0), offset: 0 },
    VET: { label: 'VET UTC+1', time: fmt(1), offset: 1 },
  };
}
