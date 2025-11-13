/**
 * Import OSM data in chunks via Supabase client
 * This bypasses CLI and uses direct database connection
 */

import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';

const supabaseUrl = 'https://dmejdxjbvzltxwrafdub.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRtZWpkeGpidnpsdHh3cmFmZHViIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjExNDAzMzMsImV4cCI6MjA3NjcxNjMzM30.Voa0u2ywgtEuCTasBmE6qpmNIWPCLrTtRQQE8LK_3gU';

const supabase = createClient(supabaseUrl, supabaseKey);

async function importRoads() {
  console.log('\n🚗 Importing roads...');
  const geojson = JSON.parse(fs.readFileSync('malta-roads.geojson', 'utf-8'));
  
  let imported = 0;
  let failed = 0;
  const batchSize = 50;
  
  for (let i = 0; i < geojson.features.length; i += batchSize) {
    const batch = geojson.features.slice(i, i + batchSize);
    
    try {
      const rows = batch
        .filter((f: any) => f.geometry?.type === 'LineString')
        .map((f: any, idx: number) => {
          const coords = f.geometry.coordinates;
          const wkt = `LINESTRING(${coords.map((c: number[]) => `${c[0]} ${c[1]}`).join(',')})`;
          
          return {
            id: parseInt(f.id?.replace('way/', '') || String(Date.now() + i + idx)),
            osm_id: f.properties?.['@id'] || null,
            name: f.properties?.name || null,
            highway: f.properties?.highway || null,
            lanes: f.properties?.lanes ? parseInt(f.properties.lanes) : null,
            maxspeed: f.properties?.maxspeed || null,
            surface: f.properties?.surface || null,
            lit: f.properties?.lit || null,
            sidewalk: f.properties?.sidewalk || null,
            oneway: f.properties?.oneway || null,
            width: f.properties?.width ? parseFloat(f.properties.width) : null,
            geometry: wkt,
            tags: f.properties || {}
          };
        });
      
      if (rows.length === 0) continue;
      
      const { error } = await supabase.from('osm_roads').insert(rows);
      
      if (error) {
        console.error(`   ⚠️  Batch ${i}-${i + batchSize} error:`, error.message);
        failed += rows.length;
      } else {
        imported += rows.length;
        process.stdout.write(`\r   Progress: ${imported}/${geojson.features.length} roads...`);
      }
    } catch (error) {
      console.error(`   ⚠️  Exception in batch ${i}:`, error);
      failed += batch.length;
    }
  }
  
  console.log(`\n   ✅ Imported: ${imported} roads`);
  if (failed > 0) console.log(`   ⚠️  Failed: ${failed}`);
}

async function importPOIs() {
  console.log('\n📍 Importing POIs...');
  const geojson = JSON.parse(fs.readFileSync('malta-pois.geojson', 'utf-8'));
  
  let imported = 0;
  let failed = 0;
  const batchSize = 100;
  
  for (let i = 0; i < geojson.features.length; i += batchSize) {
    const batch = geojson.features.slice(i, i + batchSize);
    
    try {
      const rows = batch
        .filter((f: any) => f.geometry?.type === 'Point')
        .map((f: any, idx: number) => {
          const coords = f.geometry.coordinates;
          const wkt = `POINT(${coords[0]} ${coords[1]})`;
          
          return {
            id: parseInt(f.id?.replace('node/', '') || String(Date.now() + i + idx)),
            osm_id: f.properties?.['@id'] || null,
            name: f.properties?.name || null,
            amenity: f.properties?.amenity || null,
            shop: f.properties?.shop || null,
            tourism: f.properties?.tourism || null,
            leisure: f.properties?.leisure || null,
            building: f.properties?.building || null,
            geometry: wkt,
            tags: f.properties || {}
          };
        });
      
      if (rows.length === 0) continue;
      
      const { error } = await supabase.from('osm_pois').insert(rows);
      
      if (error) {
        console.error(`   ⚠️  Batch ${i}-${i + batchSize} error:`, error.message);
        failed += rows.length;
      } else {
        imported += rows.length;
        process.stdout.write(`\r   Progress: ${imported}/${geojson.features.length} POIs...`);
      }
    } catch (error) {
      console.error(`   ⚠️  Exception in batch ${i}:`, error);
      failed += batch.length;
    }
  }
  
  console.log(`\n   ✅ Imported: ${imported} POIs`);
  if (failed > 0) console.log(`   ⚠️  Failed: ${failed}`);
}

async function main() {
  console.log('🚀 OSM Data Import');
  console.log('═'.repeat(60));
  
  await importRoads();
  await importPOIs();
  
  console.log('\n🎉 Import complete!');
  console.log('\nNext: Enrich all bus stops');
}

main().catch(console.error);
