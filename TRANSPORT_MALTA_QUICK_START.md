# 🚀 Transport Malta Integration - Quick Start Guide

**Ready to implement in 4 simple steps!**

---

## ✅ **WHAT'S BEEN PREPARED**

1. ✅ **Database Schema** - Complete tables and functions created
2. ✅ **Scraper Code** - Playwright-based scraper ready
3. ✅ **Intelligence Analyzer** - Timetable analysis functions
4. ✅ **Implementation Plan** - Comprehensive 3-week roadmap

---

## 🚀 **QUICK START (30 minutes)**

### **Step 1: Install Dependencies** (5 min)

```bash
cd c:\pure-beginning-place

# Install Playwright
npm install --save-dev playwright @playwright/test

# Install Playwright browsers
npx playwright install chromium

# Install TypeScript execution
npm install --save-dev tsx
```

---

### **Step 2: Apply Database Migration** (2 min)

The schema has been created. Now apply the remaining tables:

```bash
# Run the migration file
npx supabase db push
```

Or manually in Supabase Dashboard → SQL Editor:
```sql
-- Run the contents of:
-- supabase/migrations/20251112_transport_malta_data.sql
```

---

### **Step 3: Test Scraper** (10 min)

Test on a single route first:

```typescript
// Create test file: scripts/test-scraper.ts
import { chromium } from 'playwright';

async function testScrape() {
  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();
  
  // Test Route 13A
  await page.goto('https://www.publictransport.com.mt/route-13a/');
  await page.waitForLoadState('networkidle');
  
  // Extract stops
  const stops = await page.evaluate(() => {
    const stopElements = document.querySelectorAll('tr, .stop-row');
    const stops: any[] = [];
    
    stopElements.forEach((el, index) => {
      const text = el.textContent?.trim() || '';
      const match = text.match(/^(.+?)\s+-\s+(\d+)$/);
      
      if (match) {
        stops.push({
          name: match[1].trim(),
          stopId: match[2],
          sequence: index + 1
        });
      }
    });
    
    return stops;
  });
  
  console.log('Found stops:', stops);
  await browser.close();
}

testScrape();
```

Run it:
```bash
npx tsx scripts/test-scraper.ts
```

---

### **Step 4: Run Initial Scrape** (2-4 hours)

```bash
# Full scrape of all routes
npx tsx scripts/scrape-transport-malta.ts
```

**What happens:**
- Scrapes 200+ routes
- Extracts 10,000+ stop-route combinations
- Saves to database
- Creates scrape log

**Monitor progress:**
```sql
-- Check progress in Supabase
SELECT * FROM transport_malta_scrape_log
ORDER BY started_at DESC
LIMIT 1;

-- Check routes scraped
SELECT COUNT(*) FROM transport_malta_routes;

-- Check stops scraped
SELECT COUNT(*) FROM transport_malta_route_stops;
```

---

## 📊 **VERIFY RESULTS**

### **Check Data Quality:**

```sql
-- 1. Routes scraped
SELECT 
  category,
  COUNT(*) as route_count
FROM transport_malta_routes
GROUP BY category
ORDER BY route_count DESC;

-- Expected:
-- regular: ~150
-- airport: ~10
-- night: ~10
-- express: ~5

-- 2. Stops per route
SELECT 
  tmr.route_number,
  COUNT(tmrs.id) as stop_count
FROM transport_malta_routes tmr
LEFT JOIN transport_malta_route_stops tmrs ON tmrs.route_id = tmr.id
GROUP BY tmr.route_number
ORDER BY stop_count DESC
LIMIT 10;

-- Expected: 20-60 stops per route

-- 3. Sample route data
SELECT 
  tmr.route_number,
  tmr.route_name,
  tmr.frequency_text,
  COUNT(tmrs.id) as stops
FROM transport_malta_routes tmr
LEFT JOIN transport_malta_route_stops tmrs ON tmrs.route_id = tmr.id
WHERE tmr.route_number = '13A'
GROUP BY tmr.id, tmr.route_number, tmr.route_name, tmr.frequency_text;
```

---

## 🔗 **NEXT: STOP MAPPING**

### **Automatic Matching Script:**

```typescript
// scripts/map-stops.ts
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

async function mapStops() {
  // Get all our bus stops
  const { data: ourStops } = await supabase
    .from('bus_stop_refs')
    .select('*');

  // Get all TM stops
  const { data: tmStops } = await supabase
    .from('transport_malta_route_stops')
    .select('stop_id, stop_name')
    .order('stop_id');

  // Remove duplicates
  const uniqueTMStops = Array.from(
    new Map(tmStops?.map(s => [s.stop_id, s]) || []).values()
  );

  console.log(`Mapping ${ourStops?.length} stops to ${uniqueTMStops.length} TM stops...`);

  let exactMatches = 0;
  let fuzzyMatches = 0;
  let noMatches = 0;

  for (const ourStop of ourStops || []) {
    // Strategy 1: Exact TM ref match
    if (ourStop.tm_ref) {
      const tmStop = uniqueTMStops.find(tm => tm.stop_id === ourStop.tm_ref);
      
      if (tmStop) {
        await supabase.from('bus_stop_transport_malta_mapping').insert({
          bus_stop_id: ourStop.id,
          tm_stop_id: tmStop.stop_id,
          tm_stop_name: tmStop.stop_name,
          confidence_score: 1.0,
          matching_method: 'exact_id'
        });
        exactMatches++;
        continue;
      }
    }

    // Strategy 2: Fuzzy name match
    const nameMatches = uniqueTMStops.filter(tm => {
      const similarity = calculateSimilarity(
        ourStop.street_name?.toLowerCase() || '',
        tm.stop_name.toLowerCase()
      );
      return similarity > 0.8;
    });

    if (nameMatches.length === 1) {
      await supabase.from('bus_stop_transport_malta_mapping').insert({
        bus_stop_id: ourStop.id,
        tm_stop_id: nameMatches[0].stop_id,
        tm_stop_name: nameMatches[0].stop_name,
        confidence_score: 0.85,
        matching_method: 'fuzzy_name'
      });
      fuzzyMatches++;
      continue;
    }

    noMatches++;
  }

  console.log(`✅ Exact matches: ${exactMatches}`);
  console.log(`✅ Fuzzy matches: ${fuzzyMatches}`);
  console.log(`⚠️  No matches: ${noMatches}`);
}

function calculateSimilarity(a: string, b: string): number {
  // Simple similarity - can be improved with Levenshtein distance
  if (a === b) return 1.0;
  if (a.includes(b) || b.includes(a)) return 0.9;
  
  const wordsA = a.split(/\s+/);
  const wordsB = b.split(/\s+/);
  const common = wordsA.filter(w => wordsB.includes(w));
  
  return common.length / Math.max(wordsA.length, wordsB.length);
}

mapStops();
```

Run it:
```bash
npx tsx scripts/map-stops.ts
```

---

## 🧮 **CALCULATE INTELLIGENCE**

```sql
-- Calculate intelligence for all mapped stops
DO $$
DECLARE
  stop_record RECORD;
BEGIN
  FOR stop_record IN 
    SELECT id FROM bus_stop_refs WHERE tm_stop_id IS NOT NULL
  LOOP
    PERFORM calculate_stop_intelligence(stop_record.id);
    PERFORM update_bus_stop_with_tm_data(stop_record.id);
  END LOOP;
END $$;

-- Verify results
SELECT 
  COUNT(*) as total_stops,
  COUNT(service_frequency_peak) as with_intelligence,
  ROUND(AVG(service_frequency_peak), 2) as avg_peak_frequency,
  ROUND(AVG(service_frequency_offpeak), 2) as avg_offpeak_frequency
FROM bus_stop_refs
WHERE tm_stop_id IS NOT NULL;
```

---

## 📈 **EXPECTED RESULTS**

### **After Initial Scrape:**
```
✅ Routes: 200+
✅ Stops: 10,000+
✅ Timetables: 100,000+
✅ Duration: 2-4 hours
```

### **After Stop Mapping:**
```
✅ Exact matches: 1,500-1,800 (75-90%)
✅ Fuzzy matches: 100-300 (5-15%)
✅ Manual review needed: 100-200 (5-10%)
```

### **After Intelligence Calculation:**
```
✅ Stops with intelligence: 1,800-2,000 (90-100%)
✅ Average peak frequency: 8-12 buses/hour
✅ Average service span: 16-18 hours
✅ Service quality scores: 0.6-0.9
```

---

## 🎯 **SUCCESS CHECKLIST**

- [ ] Dependencies installed
- [ ] Database migration applied
- [ ] Test scraper works
- [ ] Initial scrape completed
- [ ] Routes data verified
- [ ] Stops mapped (90%+ confidence)
- [ ] Intelligence calculated
- [ ] Data quality validated

---

## 🚨 **TROUBLESHOOTING**

### **Issue: Scraper fails to start**
```bash
# Reinstall Playwright
npm install --save-dev playwright
npx playwright install chromium
```

### **Issue: Database connection fails**
```bash
# Check environment variables
echo $SUPABASE_URL
echo $SUPABASE_SERVICE_ROLE_KEY

# Test connection
npx supabase db ping
```

### **Issue: No stops found**
- Check if website structure changed
- Verify selectors in scraper code
- Test manually in browser DevTools

### **Issue: Low mapping confidence**
- Review TM ref format in our data
- Check name formatting differences
- Use coordinate-based matching as fallback

---

## 📞 **SUPPORT**

**Documentation:**
- Full guide: `TRANSPORT_MALTA_IMPLEMENTATION_GUIDE.md`
- Database schema: `supabase/migrations/20251112_transport_malta_data.sql`
- Scraper code: `scripts/scrape-transport-malta.ts`

**Next Steps:**
1. Run initial scrape
2. Map stops
3. Calculate intelligence
4. Integrate with algorithms
5. Set up automation

---

## ✅ **READY TO START!**

**Estimated Time:** 
- Setup: 30 minutes
- Initial scrape: 2-4 hours
- Stop mapping: 1-2 hours
- Intelligence calculation: 30 minutes

**Total:** ~4-7 hours for complete data pipeline

**Let's go! 🚀**

