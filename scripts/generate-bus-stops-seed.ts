/**
 * Generate SQL seed migration for bus_stop_refs from CSV data
 */

import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

interface BusStopRow {
  'Active': string;
  'Ref N° (Bus Shelter)': string;
  'Bus Stop Name': string;
  'TM N° (Bus Stop)': string;
  'GMaps link': string;
  'GPS Coordinates': string;
  'locality_code': string;
  'council_code': string;
  'Street'?: string;
}

function parseCoordinates(coordStr: string): { lat: number | null; lng: number | null } {
  if (!coordStr || coordStr === 'X') {
    return { lat: null, lng: null };
  }
  
  const parts = coordStr.trim().replace(/\s/g, '').split(',');
  if (parts.length !== 2) {
    return { lat: null, lng: null };
  }
  
  try {
    const lat = parseFloat(parts[0]);
    const lng = parseFloat(parts[1]);
    return { lat, lng };
  } catch {
    return { lat: null, lng: null };
  }
}

function escapeSqlString(s: string): string {
  if (!s) return '';
  return s.replace(/'/g, "''");
}

function parseCsv(content: string): BusStopRow[] {
  const lines = content.split('\n');
  const headers = lines[0].split(',');
  
  const rows: BusStopRow[] = [];
  
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    if (!line.trim()) continue;
    
    // Simple CSV parsing (handles basic cases)
    const values = line.split(',');
    const row: any = {};
    
    headers.forEach((header, index) => {
      row[header.trim()] = values[index]?.trim() || '';
    });
    
    rows.push(row as BusStopRow);
  }
  
  return rows;
}

async function generateSql() {
  const csvPath = path.join(__dirname, '..', 'test-data', 'bus_stops.csv');
  const csvContent = fs.readFileSync(csvPath, 'utf-8');
  
  const rows = parseCsv(csvContent);
  
  const sqlLines: string[] = [];
  sqlLines.push('-- Seed bus_stop_refs with real Malta bus stop data');
  sqlLines.push('-- Generated from bus_stops.csv');
  sqlLines.push('');
  sqlLines.push('-- Clear existing test data');
  sqlLines.push("DELETE FROM bus_stop_refs WHERE tm_ref LIKE 'VLT-%' OR tm_ref LIKE 'SLM-%' OR tm_ref LIKE 'MST-%' OR tm_ref LIKE 'BKR-%' OR tm_ref LIKE 'STJ-%';");
  sqlLines.push('');
  sqlLines.push('-- Insert real bus stops');
  sqlLines.push('INSERT INTO bus_stop_refs (tm_ref, street_name, locality, lat, lng, active, tenant_id, notes)');
  sqlLines.push('SELECT');
  sqlLines.push('  data.tm_ref,');
  sqlLines.push('  data.street_name,');
  sqlLines.push('  l.name as locality,');
  sqlLines.push('  data.lat,');
  sqlLines.push('  data.lng,');
  sqlLines.push('  data.active,');
  sqlLines.push('  t.id as tenant_id,');
  sqlLines.push('  data.notes');
  sqlLines.push('FROM (VALUES');
  
  const values: string[] = [];
  
  for (const row of rows) {
    const tmRef = row['Ref N° (Bus Shelter)'];
    const busStopName = row['Bus Stop Name'];
    const tmNumber = row['TM N° (Bus Stop)'];
    const coords = row['GPS Coordinates'];
    const localityCode = row['locality_code'];
    const street = row['Street'] || '';
    const activeStatus = row['Active'];
    
    // Skip if no locality code
    if (!localityCode) continue;
    
    // Parse coordinates
    const { lat, lng } = parseCoordinates(coords);
    if (lat === null || lng === null) continue;
    
    // Determine if active
    const isActive = activeStatus === 'Shelter Active';
    
    // Build street name
    const streetName = street || busStopName;
    
    // Build notes
    const notesParts: string[] = [];
    if (tmNumber) notesParts.push(`TM #${tmNumber}`);
    if (busStopName) notesParts.push(busStopName);
    const notes = notesParts.length > 0 ? notesParts.join(' - ') : null;
    
    // Create SQL value tuple
    const value = `  ('${escapeSqlString(tmRef)}', '${escapeSqlString(streetName)}', '${localityCode}', ${lat}, ${lng}, ${isActive}, ${notes ? `'${escapeSqlString(notes)}'` : 'NULL'})`;
    values.push(value);
  }
  
  sqlLines.push(values.join(',\n'));
  sqlLines.push(') AS data(tm_ref, street_name, locality_code, lat, lng, active, notes)');
  sqlLines.push('JOIN localities l ON l.code = data.locality_code');
  sqlLines.push('JOIN tenants t ON t.locality_id = l.id');
  sqlLines.push('ON CONFLICT (tm_ref) DO UPDATE SET');
  sqlLines.push('  street_name = EXCLUDED.street_name,');
  sqlLines.push('  locality = EXCLUDED.locality,');
  sqlLines.push('  lat = EXCLUDED.lat,');
  sqlLines.push('  lng = EXCLUDED.lng,');
  sqlLines.push('  active = EXCLUDED.active,');
  sqlLines.push('  tenant_id = EXCLUDED.tenant_id,');
  sqlLines.push('  notes = EXCLUDED.notes,');
  sqlLines.push('  updated_at = NOW();');
  sqlLines.push('');
  sqlLines.push(`-- Total bus stops inserted: ${values.length}`);
  
  const sql = sqlLines.join('\n');
  
  // Write to migration file
  const migrationPath = path.join(__dirname, '..', 'supabase', 'migrations', '20251103100002_seed_bus_stops_real_data.sql');
  fs.writeFileSync(migrationPath, sql, 'utf-8');
  
  console.log('✅ Generated migration file: 20251103100002_seed_bus_stops_real_data.sql');
  console.log(`   Total bus stops with valid coordinates: ${values.length}`);
}

generateSql().catch(console.error);
