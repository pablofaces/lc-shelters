/**
 * Analyze Transport Malta Timetable PDF
 * Extract route and stop information
 */

const fs = require('fs');
const { PDFParse } = require('pdf-parse');

async function analyzePDF() {
  console.log('📄 Analyzing Transport Malta Timetable PDF...\n');

  try {
    // Read the PDF file
    const dataBuffer = fs.readFileSync('c:\\pure-beginning-place\\timetable_2025_11.pdf');
    
    console.log('📊 Parsing PDF...');
    const parser = new PDFParse();
    const data = await parser.parse(dataBuffer);
    
    console.log('\n✅ PDF Parsed Successfully!\n');
    console.log('📋 PDF Information:');
    console.log(`  Pages: ${data.numpages}`);
    console.log(`  Text Length: ${data.text.length} characters`);
    
    // Extract first 3000 characters to see structure
    console.log('\n📝 First 3000 characters:\n');
    console.log('─'.repeat(80));
    console.log(data.text.substring(0, 3000));
    console.log('─'.repeat(80));
    
    // Look for route patterns
    console.log('\n🔍 Analyzing content...\n');
    
    // Pattern 1: Route numbers
    const routePattern = /\b(?:Route\s+)?(\d+[A-Z]?|X\d+|TD\d+|N\d+)\b/gi;
    const routes = new Set();
    let match;
    
    while ((match = routePattern.exec(data.text)) !== null) {
      routes.add(match[1]);
    }
    
    console.log(`📍 Found ${routes.size} unique route numbers:`);
    const routeArray = Array.from(routes).sort();
    console.log(routeArray.slice(0, 30).join(', '));
    if (routeArray.length > 30) {
      console.log(`... and ${routeArray.length - 30} more`);
    }
    
    // Pattern 2: Times
    const timePattern = /\b([0-2]\d:[0-5]\d)\b/g;
    const times = [];
    
    while ((match = timePattern.exec(data.text)) !== null) {
      times.push(match[1]);
    }
    
    console.log(`\n⏰ Found ${times.length} time entries`);
    console.log(`Sample times: ${times.slice(0, 15).join(', ')}`);
    
    // Save full text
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
    console.log(`✅ Found ${times.length} time entries`);
    
    console.log('\n🎯 CONCLUSION:');
    
    if (routes.size > 50 && times.length > 100) {
      console.log('✅ This PDF contains comprehensive timetable data!');
      console.log('✅ We can extract route-stop-time information from this!');
      console.log('\n📝 This is PERFECT for our needs!');
      console.log('   We can parse this instead of scraping the website!');
    } else {
      console.log('⚠️  PDF may not contain complete timetable data');
    }
    
  } catch (error) {
    console.error('❌ Error analyzing PDF:', error);
  }
}

// Run analysis
analyzePDF();
