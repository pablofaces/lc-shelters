/**
 * Analyze Transport Malta Timetable PDF
 * Extract route and stop information
 */

import fs from 'fs';
const pdfParse = require('pdf-parse');

async function analyzePDF() {
  console.log('📄 Analyzing Transport Malta Timetable PDF...\n');

  try {
    // Read the PDF file
    const dataBuffer = fs.readFileSync('c:\\pure-beginning-place\\timetable_2025_11.pdf');
    
    console.log('📊 Parsing PDF...');
    const data = await pdfParse(dataBuffer);
    
    console.log('\n✅ PDF Parsed Successfully!\n');
    console.log('📋 PDF Information:');
    console.log(`  Pages: ${data.numpages}`);
    console.log(`  Text Length: ${data.text.length} characters`);
    console.log(`  Info:`, data.info);
    
    // Extract first 2000 characters to see structure
    console.log('\n📝 First 2000 characters:\n');
    console.log('─'.repeat(80));
    console.log(data.text.substring(0, 2000));
    console.log('─'.repeat(80));
    
    // Look for route patterns
    console.log('\n🔍 Analyzing content...\n');
    
    // Pattern 1: Route numbers (e.g., "Route 13A", "13A", etc.)
    const routePattern = /\b(?:Route\s+)?(\d+[A-Z]?|X\d+|TD\d+|N\d+)\b/gi;
    const routes = new Set<string>();
    let match;
    
    while ((match = routePattern.exec(data.text)) !== null) {
      routes.add(match[1]);
    }
    
    console.log(`📍 Found ${routes.size} unique route numbers:`);
    const routeArray = Array.from(routes).sort();
    console.log(routeArray.slice(0, 20).join(', '));
    if (routeArray.length > 20) {
      console.log(`... and ${routeArray.length - 20} more`);
    }
    
    // Pattern 2: Stop IDs (numbers like "2550", "320", etc.)
    const stopIdPattern = /\b(\d{3,4})\b/g;
    const stopIds = new Set<string>();
    
    while ((match = stopIdPattern.exec(data.text)) !== null) {
      const id = match[1];
      // Filter out years, times, etc.
      if (id.length === 3 || id.length === 4) {
        if (parseInt(id) < 9000) { // Reasonable stop ID range
          stopIds.add(id);
        }
      }
    }
    
    console.log(`\n🚏 Found ${stopIds.size} potential stop IDs`);
    
    // Pattern 3: Times (e.g., "05:40", "14:30")
    const timePattern = /\b([0-2]\d:[0-5]\d)\b/g;
    const times = [];
    
    while ((match = timePattern.exec(data.text)) !== null) {
      times.push(match[1]);
    }
    
    console.log(`\n⏰ Found ${times.length} time entries`);
    console.log(`Sample times: ${times.slice(0, 10).join(', ')}`);
    
    // Check for table structure
    console.log('\n📊 Checking for table structure...');
    const lines = data.text.split('\n');
    console.log(`Total lines: ${lines.length}`);
    
    // Look for lines with multiple columns (tabs or spaces)
    const tableLines = lines.filter(line => {
      const parts = line.trim().split(/\s{2,}|\t/);
      return parts.length >= 3 && parts.some(p => /\d{2}:\d{2}/.test(p));
    });
    
    console.log(`Lines with table structure: ${tableLines.length}`);
    
    if (tableLines.length > 0) {
      console.log('\n📋 Sample table lines:');
      tableLines.slice(0, 5).forEach(line => {
        console.log(`  ${line}`);
      });
    }
    
    // Save full text for analysis
    console.log('\n💾 Saving full text to file...');
    fs.writeFileSync(
      'c:\\pure-beginning-place\\timetable_2025_11_extracted.txt',
      data.text,
      'utf-8'
    );
    console.log('✅ Saved to: timetable_2025_11_extracted.txt');
    
    // Summary
    console.log('\n' + '='.repeat(80));
    console.log('📊 SUMMARY:');
    console.log('='.repeat(80));
    console.log(`✅ PDF contains ${data.numpages} pages`);
    console.log(`✅ Found ${routes.size} unique routes`);
    console.log(`✅ Found ${stopIds.size} potential stop IDs`);
    console.log(`✅ Found ${times.length} time entries`);
    console.log(`✅ Found ${tableLines.length} lines with table structure`);
    console.log('\n🎯 CONCLUSION:');
    
    if (routes.size > 50 && times.length > 100) {
      console.log('✅ This PDF contains comprehensive timetable data!');
      console.log('✅ We can extract route-stop-time information from this!');
      console.log('\n📝 Next steps:');
      console.log('  1. Parse the table structure');
      console.log('  2. Extract route-stop associations');
      console.log('  3. Extract timetable data');
      console.log('  4. Import to database');
    } else {
      console.log('⚠️  PDF may not contain complete timetable data');
      console.log('   Consider using web scraping or official API instead');
    }
    
  } catch (error) {
    console.error('❌ Error analyzing PDF:', error);
  }
}

// Run analysis
analyzePDF();
