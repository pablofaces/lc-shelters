/**
 * Simple OSM Extractor
 * Extracts roads and POIs from Malta OSM data without osmium-tool
 * Uses osm-pbf-parser (pure Node.js)
 */

import * as fs from 'fs';
import { execSync } from 'child_process';

console.log('🗺️  Simple OSM Extractor');
console.log('═'.repeat(60));

// Check if osmtogeojson is available
try {
  execSync('osmtogeojson --version', { stdio: 'ignore' });
  console.log('✅ osmtogeojson is installed');
} catch {
  console.error('❌ osmtogeojson not found. Installing...');
  execSync('npm install -g osmtogeojson', { stdio: 'inherit' });
}

// Since we don't have osmium-tool, we'll use a simpler approach:
// Convert the entire PBF to GeoJSON, then filter in JavaScript

console.log('\n📥 Converting malta-latest.osm.pbf to GeoJSON...');
console.log('   This may take 5-10 minutes for the full Malta dataset');

try {
  // Convert entire file to GeoJSON
  console.log('   Running: osmtogeojson malta-latest.osm.pbf > malta-full.geojson');
  execSync('osmtogeojson malta-latest.osm.pbf > malta-full.geojson', { 
    stdio: 'inherit',
    cwd: process.cwd()
  });
  
  console.log('\n✅ Conversion complete!');
  
  // Now filter the GeoJSON
  console.log('\n🔍 Filtering roads and POIs from GeoJSON...');
  
  const geojson = JSON.parse(fs.readFileSync('malta-full.geojson', 'utf-8'));
  console.log(`   Total features: ${geojson.features.length}`);
  
  // Filter roads (LineStrings with highway tag)
  const roads = {
    type: 'FeatureCollection',
    features: geojson.features.filter((f: any) => 
      f.geometry?.type === 'LineString' && 
      f.properties?.highway
    )
  };
  
  // Filter POIs (Points with amenity, shop, tourism, or leisure tags)
  const pois = {
    type: 'FeatureCollection',
    features: geojson.features.filter((f: any) => 
      f.geometry?.type === 'Point' && 
      (f.properties?.amenity || f.properties?.shop || 
       f.properties?.tourism || f.properties?.leisure)
    )
  };
  
  console.log(`   Roads found: ${roads.features.length}`);
  console.log(`   POIs found: ${pois.features.length}`);
  
  // Save filtered files
  fs.writeFileSync('malta-roads.geojson', JSON.stringify(roads, null, 2));
  fs.writeFileSync('malta-pois.geojson', JSON.stringify(pois, null, 2));
  
  console.log('\n✅ Filtered files created:');
  console.log('   - malta-roads.geojson');
  console.log('   - malta-pois.geojson');
  
  // Clean up full file
  console.log('\n🧹 Cleaning up temporary files...');
  fs.unlinkSync('malta-full.geojson');
  
  console.log('\n🎉 Extraction complete!');
  console.log('\nNext: Run import-osm-data.ts to import into Supabase');
  
} catch (error) {
  console.error('\n❌ Error during extraction:', error);
  process.exit(1);
}
