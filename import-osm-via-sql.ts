/**
 * OSM Data Import via SQL
 * Generates SQL INSERT statements from GeoJSON files
 */

import * as fs from 'fs';

console.log('🚀 OSM Data Import - SQL Generator');
console.log('═'.repeat(60));

function generateRoadsSQL(geojsonPath: string): string {
  console.log('\n🚗 Processing roads...');
  const geojson = JSON.parse(fs.readFileSync(geojsonPath, 'utf-8'));
  
  const inserts: string[] = [];
  let count = 0;
  
  for (const feature of geojson.features) {
    if (!feature.geometry || feature.geometry.type !== 'LineString') continue;
    
    const coords = feature.geometry.coordinates;
    const wkt = `LINESTRING(${coords.map((c: number[]) => `${c[0]} ${c[1]}`).join(',')})`;
    
    const props = feature.properties || {};
    const id = feature.id || Date.now() + count;
    
    inserts.push(`(
      ${id},
      ${props['@id'] || props.id || 'NULL'},
      ${props.name ? `'${props.name.replace(/'/g, "''")}'` : 'NULL'},
      ${props.highway ? `'${props.highway}'` : 'NULL'},
      ${props.lanes ? parseInt(props.lanes) : 'NULL'},
      ${props.maxspeed ? `'${props.maxspeed}'` : 'NULL'},
      ${props.surface ? `'${props.surface}'` : 'NULL'},
      ${props.lit ? `'${props.lit}'` : 'NULL'},
      ${props.sidewalk ? `'${props.sidewalk}'` : 'NULL'},
      ${props.oneway ? `'${props.oneway}'` : 'NULL'},
      ${props.width ? parseFloat(props.width) : 'NULL'},
      ST_GeogFromText('SRID=4326;${wkt}'),
      '${JSON.stringify(props).replace(/'/g, "''")}'::jsonb
    )`);
    
    count++;
    if (count % 1000 === 0) {
      process.stdout.write(`\r   Processed: ${count} roads...`);
    }
  }
  
  console.log(`\r   ✅ Processed: ${count} roads`);
  
  // Split into batches of 100
  const batches: string[] = [];
  for (let i = 0; i < inserts.length; i += 100) {
    const batch = inserts.slice(i, i + 100);
    batches.push(`
-- Batch ${Math.floor(i / 100) + 1} (${batch.length} roads)
INSERT INTO osm_roads (id, osm_id, name, highway, lanes, maxspeed, surface, lit, sidewalk, oneway, width, geometry, tags)
VALUES
${batch.join(',\n')}
ON CONFLICT (id) DO NOTHING;
`);
  }
  
  return batches.join('\n');
}

function generatePOIsSQL(geojsonPath: string): string {
  console.log('\n📍 Processing POIs...');
  const geojson = JSON.parse(fs.readFileSync(geojsonPath, 'utf-8'));
  
  const inserts: string[] = [];
  let count = 0;
  
  for (const feature of geojson.features) {
    if (!feature.geometry || feature.geometry.type !== 'Point') continue;
    
    const coords = feature.geometry.coordinates;
    const wkt = `POINT(${coords[0]} ${coords[1]})`;
    
    const props = feature.properties || {};
    const id = feature.id || Date.now() + count;
    
    inserts.push(`(
      ${id},
      ${props['@id'] || props.id || 'NULL'},
      ${props.name ? `'${props.name.replace(/'/g, "''")}'` : 'NULL'},
      ${props.amenity ? `'${props.amenity}'` : 'NULL'},
      ${props.shop ? `'${props.shop}'` : 'NULL'},
      ${props.tourism ? `'${props.tourism}'` : 'NULL'},
      ${props.leisure ? `'${props.leisure}'` : 'NULL'},
      ${props.building ? `'${props.building}'` : 'NULL'},
      ST_GeogFromText('SRID=4326;${wkt}'),
      '${JSON.stringify(props).replace(/'/g, "''")}'::jsonb
    )`);
    
    count++;
    if (count % 1000 === 0) {
      process.stdout.write(`\r   Processed: ${count} POIs...`);
    }
  }
  
  console.log(`\r   ✅ Processed: ${count} POIs`);
  
  // Split into batches of 100
  const batches: string[] = [];
  for (let i = 0; i < inserts.length; i += 100) {
    const batch = inserts.slice(i, i + 100);
    batches.push(`
-- Batch ${Math.floor(i / 100) + 1} (${batch.length} POIs)
INSERT INTO osm_pois (id, osm_id, name, amenity, shop, tourism, leisure, building, geometry, tags)
VALUES
${batch.join(',\n')}
ON CONFLICT (id) DO NOTHING;
`);
  }
  
  return batches.join('\n');
}

async function main() {
  try {
    // Generate SQL for roads
    const roadsSQL = generateRoadsSQL('malta-roads.geojson');
    fs.writeFileSync('import-roads.sql', roadsSQL);
    console.log('\n✅ Created: import-roads.sql');
    
    // Generate SQL for POIs
    const poisSQL = generatePOIsSQL('malta-pois.geojson');
    fs.writeFileSync('import-pois.sql', poisSQL);
    console.log('✅ Created: import-pois.sql');
    
    console.log('\n📊 Summary:');
    console.log(`   Roads SQL: ${(fs.statSync('import-roads.sql').size / 1024 / 1024).toFixed(2)} MB`);
    console.log(`   POIs SQL: ${(fs.statSync('import-pois.sql').size / 1024 / 1024).toFixed(2)} MB`);
    
    console.log('\n🎉 SQL files generated!');
    console.log('\nNext: I will import these via MCP');
    
  } catch (error) {
    console.error('\n❌ Error:', error);
    process.exit(1);
  }
}

main();
