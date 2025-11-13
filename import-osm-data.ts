/**
 * OSM Data Import Script
 * Imports Malta OSM data (roads and POIs) into Supabase
 */

import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';
import * as path from 'path';

// Supabase configuration
const supabaseUrl = 'https://dmejdxjbvzltxwrafdub.supabase.co';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseKey) {
  console.error('❌ SUPABASE_SERVICE_ROLE_KEY environment variable is required');
  console.error('   Get it from: https://supabase.com/dashboard/project/dmejdxjbvzltxwrafdub/settings/api');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

/**
 * Import roads from GeoJSON
 */
async function importRoads(filePath: string) {
  console.log('\n🚗 Importing roads from:', filePath);
  
  if (!fs.existsSync(filePath)) {
    console.error('❌ File not found:', filePath);
    return;
  }

  const geojson = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
  console.log(`   Found ${geojson.features.length} road features`);
  
  let imported = 0;
  let failed = 0;
  const batchSize = 50; // Smaller batches for reliability
  
  for (let i = 0; i < geojson.features.length; i += batchSize) {
    const batch = geojson.features.slice(i, i + batchSize);
    
    try {
      const rows = batch
        .filter((feature: any) => feature.geometry && feature.geometry.type === 'LineString')
        .map((feature: any, idx: number) => {
          const coords = feature.geometry.coordinates;
          const wkt = `LINESTRING(${coords.map((c: number[]) => `${c[0]} ${c[1]}`).join(',')})`;
          
          return {
            id: feature.id || (Date.now() + i + idx),
            osm_id: feature.properties?.['@id'] || feature.properties?.id,
            name: feature.properties?.name,
            highway: feature.properties?.highway,
            lanes: feature.properties?.lanes ? parseInt(feature.properties.lanes) : null,
            maxspeed: feature.properties?.maxspeed,
            surface: feature.properties?.surface,
            lit: feature.properties?.lit,
            sidewalk: feature.properties?.sidewalk,
            oneway: feature.properties?.oneway,
            width: feature.properties?.width ? parseFloat(feature.properties.width) : null,
            geometry: wkt,
            tags: feature.properties
          };
        });
      
      if (rows.length === 0) continue;
      
      const { error } = await supabase.from('osm_roads').insert(rows);
      
      if (error) {
        console.error(`   ⚠️  Error importing batch ${i}-${i + batchSize}:`, error.message);
        failed += rows.length;
      } else {
        imported += rows.length;
        process.stdout.write(`\r   Progress: ${imported} roads imported...`);
      }
    } catch (error) {
      console.error(`   ⚠️  Exception in batch ${i}-${i + batchSize}:`, error);
      failed += batch.length;
    }
  }
  
  console.log(`\n   ✅ Total roads imported: ${imported}`);
  if (failed > 0) {
    console.log(`   ⚠️  Failed: ${failed}`);
  }
}

/**
 * Import POIs from GeoJSON
 */
async function importPOIs(filePath: string) {
  console.log('\n📍 Importing POIs from:', filePath);
  
  if (!fs.existsSync(filePath)) {
    console.error('❌ File not found:', filePath);
    return;
  }

  const geojson = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
  console.log(`   Found ${geojson.features.length} POI features`);
  
  let imported = 0;
  let failed = 0;
  const batchSize = 100;
  
  for (let i = 0; i < geojson.features.length; i += batchSize) {
    const batch = geojson.features.slice(i, i + batchSize);
    
    try {
      const rows = batch
        .filter((feature: any) => feature.geometry && feature.geometry.type === 'Point')
        .map((feature: any, idx: number) => {
          const coords = feature.geometry.coordinates;
          const wkt = `POINT(${coords[0]} ${coords[1]})`;
          
          return {
            id: feature.id || (Date.now() + i + idx),
            osm_id: feature.properties?.['@id'] || feature.properties?.id,
            name: feature.properties?.name,
            amenity: feature.properties?.amenity,
            shop: feature.properties?.shop,
            tourism: feature.properties?.tourism,
            leisure: feature.properties?.leisure,
            building: feature.properties?.building,
            geometry: wkt,
            tags: feature.properties
          };
        });
      
      if (rows.length === 0) continue;
      
      const { error } = await supabase.from('osm_pois').insert(rows);
      
      if (error) {
        console.error(`   ⚠️  Error importing batch ${i}-${i + batchSize}:`, error.message);
        failed += rows.length;
      } else {
        imported += rows.length;
        process.stdout.write(`\r   Progress: ${imported} POIs imported...`);
      }
    } catch (error) {
      console.error(`   ⚠️  Exception in batch ${i}-${i + batchSize}:`, error);
      failed += batch.length;
    }
  }
  
  console.log(`\n   ✅ Total POIs imported: ${imported}`);
  if (failed > 0) {
    console.log(`   ⚠️  Failed: ${failed}`);
  }
}

/**
 * Get statistics
 */
async function getStatistics() {
  console.log('\n📊 Getting OSM statistics...');
  
  const { data, error } = await supabase.rpc('get_osm_statistics');
  
  if (error) {
    console.error('   ❌ Error getting statistics:', error);
    return;
  }
  
  console.log('\n   Statistics:');
  console.log('   ├─ Roads:', data.roads?.total || 0);
  if (data.roads?.by_type) {
    console.log('   │  Top types:');
    Object.entries(data.roads.by_type).slice(0, 5).forEach(([type, count]) => {
      console.log(`   │  ├─ ${type}: ${count}`);
    });
  }
  console.log('   └─ POIs:', data.pois?.total || 0);
  if (data.pois?.by_amenity) {
    console.log('      Top amenities:');
    Object.entries(data.pois.by_amenity).slice(0, 5).forEach(([amenity, count]) => {
      console.log(`      ├─ ${amenity}: ${count}`);
    });
  }
}

/**
 * Main function
 */
async function main() {
  console.log('🚀 OSM Data Import');
  console.log('═'.repeat(60));
  
  const roadsFile = process.argv[2] || 'malta-roads.geojson';
  const poisFile = process.argv[3] || 'malta-pois.geojson';
  
  console.log('\nFiles to import:');
  console.log('  Roads:', roadsFile);
  console.log('  POIs:', poisFile);
  
  // Import roads
  await importRoads(roadsFile);
  
  // Import POIs
  await importPOIs(poisFile);
  
  // Get statistics
  await getStatistics();
  
  console.log('\n✅ Import complete!');
  console.log('\nNext step: Run enrichment query to enrich all bus stops');
  console.log('See: OSM_POSTGIS_IMPLEMENTATION.md Step 6');
}

// Run
main().catch((error) => {
  console.error('❌ Fatal error:', error);
  process.exit(1);
});
