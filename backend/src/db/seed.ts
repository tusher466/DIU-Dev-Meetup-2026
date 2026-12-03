import { db, initSchema } from './database.js';
import crypto from 'crypto';

initSchema();

const islands = [
  {
    id: 'solis-atoll',
    name: 'Solis Atoll',
    timezone: 'VWT',
    timezone_offset: -1,
    lat: 12.45,
    lng: -68.92,
    battery_percent: 78,
    salt_inventory_vsl: 12450,
    wind_knots: 12,
    wave_height_m: 1.2,
    rainfall_mm_hr: 2.1,
    weather_updated: new Date().toISOString(),
    population: 1240,
    role: 'Solar Salt Farms & Western Observatory',
  },
  {
    id: 'koralia-harbor',
    name: 'Koralia Harbor',
    timezone: 'VWT',
    timezone_offset: -1,
    lat: 12.88,
    lng: -68.12,
    battery_percent: 62,
    salt_inventory_vsl: 8920,
    wind_knots: 18,
    wave_height_m: 1.8,
    rainfall_mm_hr: 4.5,
    weather_updated: new Date().toISOString(),
    population: 2100,
    role: 'Fisheries & Salt Export Terminal',
  },
  {
    id: 'port-vespera',
    name: 'Port Vespera',
    timezone: 'VCT',
    timezone_offset: 0,
    lat: 13.05,
    lng: -67.25,
    battery_percent: 92,
    salt_inventory_vsl: 45200,
    wind_knots: 8,
    wave_height_m: 0.9,
    rainfall_mm_hr: 1.2,
    weather_updated: new Date().toISOString(),
    population: 15400,
    role: 'Capital & National Reserve Vault',
  },
  {
    id: 'brinehaven',
    name: 'Brinehaven',
    timezone: 'VCT',
    timezone_offset: 0,
    lat: 13.22,
    lng: -66.78,
    battery_percent: 71,
    salt_inventory_vsl: 18300,
    wind_knots: 22,
    wave_height_m: 2.4,
    rainfall_mm_hr: 8.3,
    weather_updated: new Date().toISOString(),
    population: 3420,
    role: 'Brine Processing & Trade Hub',
  },
  {
    id: 'aurelia-reef',
    name: 'Aurelia Reef',
    timezone: 'VET',
    timezone_offset: 1,
    lat: 13.58,
    lng: -65.95,
    battery_percent: 45,
    salt_inventory_vsl: 6750,
    wind_knots: 28,
    wave_height_m: 2.9,
    rainfall_mm_hr: 12.4,
    weather_updated: new Date().toISOString(),
    population: 890,
    role: 'Research Outpost & Eastern Lighthouse',
  },
  {
    id: 'eastwatch-cay',
    name: 'Eastwatch Cay',
    timezone: 'VET',
    timezone_offset: 1,
    lat: 13.91,
    lng: -65.12,
    battery_percent: 38,
    salt_inventory_vsl: 4230,
    wind_knots: 35,
    wave_height_m: 3.8,
    rainfall_mm_hr: 22.1,
    weather_updated: new Date().toISOString(),
    population: 560,
    role: 'Monsoon Early Warning & Emergency Depot',
  },
];

function seedIslands() {
  const existing = db.prepare('SELECT COUNT(*) as cnt FROM islands').get() as { cnt: number };
  if (existing.cnt > 0) {
    console.log('Islands already seeded, skipping');
    return;
  }
  const stmt = db.prepare(`
    INSERT INTO islands (id, name, timezone, timezone_offset, lat, lng, battery_percent, salt_inventory_vsl, wind_knots, wave_height_m, rainfall_mm_hr, weather_updated, population, role)
    VALUES (@id, @name, @timezone, @timezone_offset, @lat, @lng, @battery_percent, @salt_inventory_vsl, @wind_knots, @wave_height_m, @rainfall_mm_hr, @weather_updated, @population, @role)
  `);
  const tx = db.transaction((items: typeof islands) => {
    for (const i of items) stmt.run(i);
  });
  tx(islands);
  console.log('Seeded 6 islands across 3 timezones');
}

function computeHash(entry: any): string {
  const canonical = `${entry.type}|${entry.island_id}|${entry.destination_island_id || ''}|${entry.raw_weight_kg}|${entry.vsl_amount}|${entry.timestamp_utc}|${entry.client_mutation_id}`;
  return crypto.createHash('sha256').update(canonical).digest('hex');
}

function seedLedger() {
  const existing = db.prepare('SELECT COUNT(*) as cnt FROM ledger').get() as { cnt: number };
  if (existing.cnt > 0) {
    console.log('Ledger already seeded');
    return;
  }
  const sample = [
    {
      id: crypto.randomUUID(),
      type: 'harvest',
      island_id: 'port-vespera',
      destination_island_id: null,
      grade: 'Grade-A',
      raw_weight_kg: 500,
      vsl_amount: 500,
      memo: 'Dawn evaporation pan collection',
      timestamp_utc: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
      timezone: 'VCT',
      local_timestamp: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
      client_mutation_id: 'seed-1-' + crypto.randomUUID(),
      sync_status: 'synced',
      created_at: new Date().toISOString(),
    },
    {
      id: crypto.randomUUID(),
      type: 'harvest',
      island_id: 'solis-atoll',
      destination_island_id: null,
      grade: 'Grade-B',
      raw_weight_kg: 1200,
      vsl_amount: 900,
      memo: 'Industrial grade – western flats',
      timestamp_utc: new Date(Date.now() - 1000 * 60 * 60 * 12).toISOString(),
      timezone: 'VWT',
      local_timestamp: new Date(Date.now() - 1000 * 60 * 60 * 13).toISOString(),
      client_mutation_id: 'seed-2-' + crypto.randomUUID(),
      sync_status: 'synced',
      created_at: new Date().toISOString(),
    },
    {
      id: crypto.randomUUID(),
      type: 'transfer',
      island_id: 'port-vespera',
      destination_island_id: 'aurelia-reef',
      grade: null,
      raw_weight_kg: 200,
      vsl_amount: 200,
      memo: 'Research outpost quarterly allocation',
      timestamp_utc: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
      timezone: 'VCT',
      local_timestamp: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
      client_mutation_id: 'seed-3-' + crypto.randomUUID(),
      sync_status: 'synced',
      created_at: new Date().toISOString(),
    },
  ];

  const stmt = db.prepare(`
    INSERT INTO ledger (id, type, island_id, destination_island_id, grade, raw_weight_kg, vsl_amount, memo, receipt_hash, timestamp_utc, timezone, local_timestamp, client_mutation_id, sync_status, created_at)
    VALUES (@id, @type, @island_id, @destination_island_id, @grade, @raw_weight_kg, @vsl_amount, @memo, @receipt_hash, @timestamp_utc, @timezone, @local_timestamp, @client_mutation_id, @sync_status, @created_at)
  `);

  const tx = db.transaction(() => {
    for (const e of sample) {
      const receipt_hash = computeHash({
        type: e.type,
        island_id: e.island_id,
        destination_island_id: e.destination_island_id,
        raw_weight_kg: e.raw_weight_kg,
        vsl_amount: e.vsl_amount,
        timestamp_utc: e.timestamp_utc,
        client_mutation_id: e.client_mutation_id,
      });
      stmt.run({ ...e, receipt_hash });
      // Update inventory for demo
      if (e.type === 'harvest') {
        db.prepare('UPDATE islands SET salt_inventory_vsl = salt_inventory_vsl + ? WHERE id = ?').run(e.vsl_amount, e.island_id);
      }
    }
  });
  tx();
  console.log('Seeded ledger with sample transactions');
}

function seedDispatches() {
  const existing = db.prepare('SELECT COUNT(*) as cnt FROM dispatches').get() as { cnt: number };
  if (existing.cnt > 0) {
    console.log('Dispatches already seeded');
    return;
  }

  const now = new Date();
  const sample = [
    {
      id: crypto.randomUUID(),
      origin_island_id: 'port-vespera',
      destination_island_id: 'brinehaven',
      cargo_type: 'Sea Salt Export',
      weight_kg: 800,
      vessel_name: 'Vespera Maru I',
      status: 'delivered',
      risk_snapshot: 'SAFE',
      corridor_id: 'port-vespera-brinehaven',
      override_justification: null,
      timestamp_utc: new Date(now.getTime() - 1000 * 60 * 60 * 20).toISOString(),
      timezone: 'VCT',
      local_timestamp: new Date(now.getTime() - 1000 * 60 * 60 * 20).toISOString(),
      client_mutation_id: 'seed-d-1-' + crypto.randomUUID(),
      sync_status: 'synced',
      created_at: now.toISOString(),
    },
    {
      id: crypto.randomUUID(),
      origin_island_id: 'koralia-harbor',
      destination_island_id: 'solis-atoll',
      cargo_type: 'Solar Batteries',
      weight_kg: 120,
      vessel_name: 'Atoll Runner',
      status: 'in_transit',
      risk_snapshot: 'CAUTION',
      corridor_id: 'koralia-harbor-solis-atoll',
      override_justification: null,
      timestamp_utc: new Date(now.getTime() - 1000 * 60 * 60 * 2).toISOString(),
      timezone: 'VWT',
      local_timestamp: new Date(now.getTime() - 1000 * 60 * 60 * 3).toISOString(),
      client_mutation_id: 'seed-d-2-' + crypto.randomUUID(),
      sync_status: 'synced',
      created_at: now.toISOString(),
    },
  ];

  const stmt = db.prepare(`
    INSERT INTO dispatches (id, origin_island_id, destination_island_id, cargo_type, weight_kg, vessel_name, status, risk_snapshot, corridor_id, override_justification, timestamp_utc, timezone, local_timestamp, client_mutation_id, sync_status, created_at)
    VALUES (@id, @origin_island_id, @destination_island_id, @cargo_type, @weight_kg, @vessel_name, @status, @risk_snapshot, @corridor_id, @override_justification, @timestamp_utc, @timezone, @local_timestamp, @client_mutation_id, @sync_status, @created_at)
  `);

  const tx = db.transaction(() => {
    for (const d of sample) stmt.run(d);
  });
  tx();
  console.log('Seeded dispatches');
}

seedIslands();
seedLedger();
seedDispatches();

console.log('Seeding complete');
