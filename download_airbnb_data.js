/**
 * Download Inside Airbnb Malta Data
 * 
 * Data source: http://insideairbnb.com/get-the-data/
 * License: Creative Commons CC0 1.0 Universal (Public Domain)
 */

import https from 'https';
import fs from 'fs';
import { pipeline } from 'stream/promises';
import { createGunzip } from 'zlib';

console.log('📥 Downloading Inside Airbnb Malta Data\n');

// Inside Airbnb Malta data URLs
// Latest data: 26 September, 2025
// Source: https://insideairbnb.com/get-the-data/
const BASE_URL = 'https://data.insideairbnb.com/malta';
const DATA_DATE = '2025-09-26';

const FILES = [
  { name: 'listings.csv.gz', path: 'data/listings.csv.gz' },
  { name: 'calendar.csv.gz', path: 'data/calendar.csv.gz' },
  { name: 'reviews.csv.gz', path: 'data/reviews.csv.gz' },
  { name: 'neighbourhoods.geojson', path: 'visualisations/neighbourhoods.geojson' }
];

async function downloadFile(url, outputPath) {
  return new Promise((resolve, reject) => {
    https.get(url, (response) => {
      if (response.statusCode === 200) {
        const fileStream = fs.createWriteStream(outputPath);
        response.pipe(fileStream);
        fileStream.on('finish', () => {
          fileStream.close();
          resolve(true);
        });
      } else if (response.statusCode === 404) {
        resolve(false); // File not found, try next date
      } else {
        reject(new Error(`HTTP ${response.statusCode}: ${response.statusMessage}`));
      }
    }).on('error', reject);
  });
}

async function decompressGzip(inputPath, outputPath) {
  const source = fs.createReadStream(inputPath);
  const destination = fs.createWriteStream(outputPath);
  const gunzip = createGunzip();
  
  await pipeline(source, gunzip, destination);
}

async function downloadAirbnbData() {
  console.log(`📅 Data date: ${DATA_DATE}`);
  console.log(`📥 Downloading all files...\n`);
  
  // Download all files
  for (const file of FILES) {
    const url = `${BASE_URL}/${DATA_DATE}/${file.path}`;
    const outputName = `airbnb_${file.name}`;
    
    console.log(`Downloading ${file.name}...`);
    console.log(`  URL: ${url}`);
    
    try {
      const success = await downloadFile(url, outputName);
      if (success) {
        console.log(`✅ Downloaded ${file.name}`);
        
        // Decompress if .gz file
        if (file.name.endsWith('.gz')) {
          const csvPath = outputName.replace('.gz', '');
          console.log(`📦 Decompressing...`);
          await decompressGzip(outputName, csvPath);
          console.log(`✅ Decompressed to ${csvPath}`);
          
          // Clean up .gz file
          fs.unlinkSync(outputName);
          
          // Check file size
          const stats = fs.statSync(csvPath);
          console.log(`   Size: ${(stats.size / 1024 / 1024).toFixed(2)} MB\n`);
        } else {
          // Check file size for non-compressed files
          const stats = fs.statSync(outputName);
          console.log(`   Size: ${(stats.size / 1024).toFixed(2)} KB\n`);
        }
      } else {
        console.log(`❌ Failed to download ${file.name}\n`);
      }
    } catch (error) {
      console.error(`❌ Error with ${file.name}: ${error.message}\n`);
    }
  }
  
  console.log('='.repeat(70));
  console.log('✅ DOWNLOAD COMPLETE');
  console.log('='.repeat(70));
  console.log(`\nData date: ${DATA_DATE}`);
  console.log('Source: Inside Airbnb (Creative Commons CC0 1.0)');
  console.log('\nFiles downloaded:');
  console.log('  - airbnb_listings.csv');
  console.log('  - airbnb_calendar.csv');
  console.log('  - airbnb_reviews.csv');
  console.log('  - airbnb_neighbourhoods.geojson');
  console.log('\nNext step: Process and map to localities');
}

// Run download
downloadAirbnbData().catch(console.error);
