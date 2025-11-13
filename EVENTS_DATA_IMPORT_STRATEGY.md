# Events Data Import Strategy
## CSV Import vs Web Scraping - Recommendation

**Date:** November 7, 2024  
**Decision:** HYBRID APPROACH (Both!)

---

## 🎯 **RECOMMENDED: HYBRID APPROACH**

### **Use BOTH CSV Import + Web Scraping**

**Why?**
1. ✅ **CSV Import** - Quick start, manual events, one-off imports
2. ✅ **Web Scraping** - Automated updates, ongoing maintenance
3. ✅ **Flexibility** - Admin can add events manually when scraping fails
4. ✅ **Reliability** - Fallback when websites change structure

---

## 📊 **IMPLEMENTATION STRATEGY**

### **Phase 4A: CSV Import Tool (Week 1)** ⭐⭐⭐⭐⭐
**Priority:** HIGH  
**Effort:** LOW (2-3 days)  
**Value:** IMMEDIATE

#### **Why Start with CSV?**
1. ✅ **Quick to implement** - 2-3 days vs 2 weeks for scraping
2. ✅ **Immediate value** - Admin can start adding events today
3. ✅ **Testing** - Validate impact calculations before automation
4. ✅ **Fallback** - Always useful when scraping fails
5. ✅ **Bulk imports** - Import historical events from spreadsheets

#### **CSV Format:**
```csv
event_name,event_type,venue_name,locality,start_date,end_date,expected_attendance,description,source_url
Isle of MTV,festival,Floriana Granaries,Floriana,2024-07-16 19:00,2024-07-16 23:00,50000,Annual free music festival,https://visitmalta.com/isle-of-mtv
Malta Jazz Festival,festival,Ta' Liesse,Valletta,2024-07-15 20:00,2024-07-17 23:00,10000,Three-day jazz festival,https://visitmalta.com/jazz
Valletta Film Festival,exhibition,Various venues,Valletta,2024-06-07,2024-06-16,5000,International film festival,https://vallettafilmfestival.com
```

#### **Implementation:**
```typescript
// src/services/EventCSVImportService.ts

import Papa from 'papaparse';
import { supabase } from '@/integrations/supabase/client';

export class EventCSVImportService {
  
  async importFromCSV(file: File): Promise<ImportResult> {
    return new Promise((resolve, reject) => {
      Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        complete: async (results) => {
          const imported = [];
          const errors = [];
          
          for (const row of results.data) {
            try {
              // Validate row
              const validation = this.validateRow(row);
              if (!validation.valid) {
                errors.push({ row, error: validation.error });
                continue;
              }
              
              // Geocode venue if no coordinates provided
              const coordinates = await this.geocodeVenue(
                row.venue_name, 
                row.locality
              );
              
              // Insert event
              const { data, error } = await supabase
                .from('events')
                .insert({
                  event_name: row.event_name,
                  event_type: row.event_type,
                  venue_name: row.venue_name,
                  locality: row.locality,
                  coordinates: `POINT(${coordinates.lng} ${coordinates.lat})`,
                  start_date: new Date(row.start_date).toISOString(),
                  end_date: new Date(row.end_date).toISOString(),
                  expected_attendance: parseInt(row.expected_attendance) || null,
                  description: row.description,
                  source_url: row.source_url,
                  data_source: 'csv_import',
                  source_event_id: `csv-${Date.now()}-${imported.length}`,
                  is_verified: true // CSV imports are manually verified
                })
                .select()
                .single();
              
              if (error) throw error;
              
              imported.push(data);
              
            } catch (error) {
              errors.push({ row, error: error.message });
            }
          }
          
          resolve({
            success: true,
            imported: imported.length,
            errors: errors.length,
            details: { imported, errors }
          });
        },
        error: (error) => {
          reject(error);
        }
      });
    });
  }
  
  validateRow(row: any): { valid: boolean; error?: string } {
    // Required fields
    if (!row.event_name) return { valid: false, error: 'Missing event_name' };
    if (!row.event_type) return { valid: false, error: 'Missing event_type' };
    if (!row.venue_name) return { valid: false, error: 'Missing venue_name' };
    if (!row.start_date) return { valid: false, error: 'Missing start_date' };
    
    // Validate dates
    const startDate = new Date(row.start_date);
    if (isNaN(startDate.getTime())) {
      return { valid: false, error: 'Invalid start_date format' };
    }
    
    if (row.end_date) {
      const endDate = new Date(row.end_date);
      if (isNaN(endDate.getTime())) {
        return { valid: false, error: 'Invalid end_date format' };
      }
      if (endDate < startDate) {
        return { valid: false, error: 'end_date before start_date' };
      }
    }
    
    // Validate event type
    const validTypes = [
      'festival', 'concert', 'sports_match', 'exhibition', 
      'street_market', 'fireworks', 'marathon', 'conference', 
      'nightlife', 'religious', 'other'
    ];
    if (!validTypes.includes(row.event_type)) {
      return { valid: false, error: `Invalid event_type: ${row.event_type}` };
    }
    
    return { valid: true };
  }
  
  async geocodeVenue(venue: string, locality: string): Promise<Coordinates> {
    // Use OSM Nominatim (free, no API key)
    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?` +
      `q=${encodeURIComponent(venue)}, ${encodeURIComponent(locality)}, Malta` +
      `&format=json&limit=1`
    );
    
    const data = await response.json();
    
    if (data.length > 0) {
      return {
        lat: parseFloat(data[0].lat),
        lng: parseFloat(data[0].lon)
      };
    }
    
    // Fallback: Malta center
    console.warn(`Could not geocode: ${venue}, ${locality}`);
    return { lat: 35.8989, lng: 14.5146 };
  }
  
  // Generate CSV template for download
  generateTemplate(): string {
    const headers = [
      'event_name',
      'event_type',
      'venue_name',
      'locality',
      'start_date',
      'end_date',
      'expected_attendance',
      'description',
      'source_url'
    ];
    
    const example = [
      'Isle of MTV',
      'festival',
      'Floriana Granaries',
      'Floriana',
      '2024-07-16 19:00',
      '2024-07-16 23:00',
      '50000',
      'Annual free music festival',
      'https://visitmalta.com/isle-of-mtv'
    ];
    
    return headers.join(',') + '\n' + example.join(',');
  }
}
```

#### **UI Component:**
```typescript
// src/components/admin/EventCSVImport.tsx

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Upload, Download, CheckCircle, XCircle } from 'lucide-react';
import { EventCSVImportService } from '@/services/EventCSVImportService';
import { toast } from 'sonner';

export function EventCSVImport() {
  const [file, setFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  
  const importService = new EventCSVImportService();
  
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setResult(null);
    }
  };
  
  const handleImport = async () => {
    if (!file) return;
    
    setImporting(true);
    try {
      const result = await importService.importFromCSV(file);
      setResult(result);
      
      if (result.errors.length === 0) {
        toast.success(`✓ Imported ${result.imported} events successfully!`);
      } else {
        toast.warning(
          `Imported ${result.imported} events with ${result.errors.length} errors`
        );
      }
    } catch (error) {
      toast.error('Failed to import CSV: ' + error.message);
    } finally {
      setImporting(false);
    }
  };
  
  const downloadTemplate = () => {
    const csv = importService.generateTemplate();
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'events_template.csv';
    a.click();
  };
  
  return (
    <Card>
      <CardHeader>
        <CardTitle>Import Events from CSV</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Download Template */}
        <div>
          <Button variant="outline" onClick={downloadTemplate}>
            <Download className="h-4 w-4 mr-2" />
            Download CSV Template
          </Button>
          <p className="text-sm text-gray-500 mt-2">
            Download a template with the correct format and an example event
          </p>
        </div>
        
        {/* File Upload */}
        <div>
          <input
            type="file"
            accept=".csv"
            onChange={handleFileChange}
            className="block w-full text-sm text-gray-500
              file:mr-4 file:py-2 file:px-4
              file:rounded-md file:border-0
              file:text-sm file:font-semibold
              file:bg-blue-50 file:text-blue-700
              hover:file:bg-blue-100"
          />
        </div>
        
        {/* Import Button */}
        {file && (
          <Button 
            onClick={handleImport} 
            disabled={importing}
            className="w-full"
          >
            <Upload className="h-4 w-4 mr-2" />
            {importing ? 'Importing...' : 'Import Events'}
          </Button>
        )}
        
        {/* Results */}
        {result && (
          <div className="mt-4 space-y-2">
            <div className="flex items-center gap-2 text-green-600">
              <CheckCircle className="h-5 w-5" />
              <span className="font-semibold">
                {result.imported} events imported successfully
              </span>
            </div>
            
            {result.errors.length > 0 && (
              <div className="flex items-center gap-2 text-red-600">
                <XCircle className="h-5 w-5" />
                <span className="font-semibold">
                  {result.errors.length} errors
                </span>
              </div>
            )}
            
            {/* Error Details */}
            {result.errors.length > 0 && (
              <details className="mt-2">
                <summary className="cursor-pointer text-sm text-gray-600">
                  View error details
                </summary>
                <div className="mt-2 space-y-1 text-sm">
                  {result.details.errors.map((err, i) => (
                    <div key={i} className="text-red-600">
                      Row {i + 2}: {err.error}
                    </div>
                  ))}
                </div>
              </details>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
```

---

### **Phase 4B: Web Scraping (Week 2-4)** ⭐⭐⭐⭐
**Priority:** MEDIUM  
**Effort:** HIGH (2 weeks)  
**Value:** AUTOMATION

#### **Why Add Scraping?**
1. ✅ **Automation** - Daily updates without manual work
2. ✅ **Completeness** - Capture all public events
3. ✅ **Freshness** - Always up-to-date
4. ✅ **Scale** - Handle hundreds of events

#### **Scraping Strategy:**

**Week 2: Core Scraper**
- VisitMalta.com scraper
- Basic deduplication
- Error handling
- Daily cron job

**Week 3: Multi-Source**
- Entertainment.com.mt
- ShowsHappening.com
- Facebook Events API
- Conflict resolution

**Week 4: Polish**
- Admin review interface
- Auto-verification rules
- Monitoring/alerts
- Performance optimization

#### **Scraper Architecture:**
```typescript
// src/services/EventScraperOrchestrator.ts

export class EventScraperOrchestrator {
  private scrapers = [
    new VisitMaltaScraper(),
    new EntertainmentScraper(),
    new ShowsHappeningScraper(),
    new FacebookEventsScraper()
  ];
  
  async runDailySync(): Promise<SyncResult> {
    console.log('🔄 Starting daily event sync...');
    
    const allEvents: ScrapedEvent[] = [];
    const errors: ScraperError[] = [];
    
    // Run all scrapers in parallel
    const results = await Promise.allSettled(
      this.scrapers.map(scraper => scraper.scrape())
    );
    
    // Collect results
    for (const result of results) {
      if (result.status === 'fulfilled') {
        allEvents.push(...result.value);
      } else {
        errors.push({
          scraper: result.reason.scraper,
          error: result.reason.message
        });
      }
    }
    
    console.log(`✓ Scraped ${allEvents.length} events from ${this.scrapers.length} sources`);
    
    // Deduplicate
    const deduplicated = this.deduplicateEvents(allEvents);
    console.log(`✓ ${deduplicated.length} unique events after deduplication`);
    
    // Geocode and enrich
    const enriched = await this.enrichEvents(deduplicated);
    
    // Save to database
    const saved = await this.saveEvents(enriched);
    
    // Calculate impacts
    await this.calculateImpacts(saved);
    
    return {
      scraped: allEvents.length,
      unique: deduplicated.length,
      saved: saved.length,
      errors: errors.length,
      details: { errors }
    };
  }
  
  private deduplicateEvents(events: ScrapedEvent[]): ScrapedEvent[] {
    const seen = new Map<string, ScrapedEvent>();
    
    for (const event of events) {
      // Create unique key: name + date + venue
      const key = [
        event.name.toLowerCase().trim(),
        event.startDate.toISOString().split('T')[0],
        event.venue.toLowerCase().trim()
      ].join('|');
      
      if (!seen.has(key)) {
        seen.set(key, event);
      } else {
        // Merge: prefer event with more data
        const existing = seen.get(key)!;
        if (event.expectedAttendance && !existing.expectedAttendance) {
          existing.expectedAttendance = event.expectedAttendance;
        }
        if (event.description && !existing.description) {
          existing.description = event.description;
        }
      }
    }
    
    return Array.from(seen.values());
  }
}
```

---

## 🔄 **AUTOMATED WORKFLOW**

### **Daily Cron Job (2:00 AM):**
```typescript
// Supabase Edge Function: event-sync-cron

Deno.cron("Daily Event Sync", "0 2 * * *", async () => {
  const orchestrator = new EventScraperOrchestrator();
  
  try {
    const result = await orchestrator.runDailySync();
    
    console.log(`
      ✓ Event sync complete
      - Scraped: ${result.scraped}
      - Unique: ${result.unique}
      - Saved: ${result.saved}
      - Errors: ${result.errors}
    `);
    
    // Send notification to admin if errors
    if (result.errors > 0) {
      await sendAdminNotification({
        type: 'event_sync_errors',
        count: result.errors,
        details: result.details.errors
      });
    }
    
  } catch (error) {
    console.error('Event sync failed:', error);
    await sendAdminNotification({
      type: 'event_sync_failed',
      error: error.message
    });
  }
});
```

---

## 🎯 **HYBRID WORKFLOW**

### **How They Work Together:**

1. **CSV Import (Manual)**
   - Admin uploads CSV with known events
   - Immediate import, no waiting
   - Marked as `is_verified: true`
   - Use for: Historical events, special events, corrections

2. **Web Scraping (Automated)**
   - Runs daily at 2:00 AM
   - Scrapes all sources
   - Deduplicates with existing events
   - Marked as `is_verified: false` (needs review)
   - Use for: Ongoing automation, discovery

3. **Admin Review**
   - View unverified events
   - Verify/edit/delete
   - Merge duplicates
   - Correct attendance estimates

---

## 📊 **COMPARISON**

| Feature | CSV Import | Web Scraping |
|---------|-----------|--------------|
| **Effort** | 2-3 days | 2 weeks |
| **Automation** | Manual | Automatic |
| **Accuracy** | High (manual) | Medium (needs review) |
| **Coverage** | Limited | Comprehensive |
| **Maintenance** | None | Ongoing (sites change) |
| **Immediate Value** | ✅ Yes | ❌ No (takes time) |
| **Long-term Value** | ⚠️ Limited | ✅ High |
| **Fallback** | ✅ Always works | ❌ Can break |

---

## 💰 **COST ANALYSIS**

### **CSV Import Only:**
- **Time:** 2-3 days
- **Cost:** €1K-2K
- **Maintenance:** Manual data entry (ongoing)
- **ROI:** ⭐⭐⭐ (Good for MVP)

### **Web Scraping Only:**
- **Time:** 2 weeks
- **Cost:** €4K-6K
- **Maintenance:** Fix scrapers when sites change
- **ROI:** ⭐⭐⭐⭐ (Good for scale)

### **Hybrid (Both):**
- **Time:** 2.5 weeks
- **Cost:** €5K-8K
- **Maintenance:** Minimal (CSV fallback)
- **ROI:** ⭐⭐⭐⭐⭐ (Best of both worlds)

---

## 🎯 **FINAL RECOMMENDATION**

### **IMPLEMENT BOTH (Hybrid Approach)**

**Timeline:**
1. **Week 1:** CSV Import Tool (quick win)
2. **Week 2-3:** Web Scraping (automation)
3. **Week 4:** Admin review interface

**Benefits:**
- ✅ **Immediate value** (CSV import works day 1)
- ✅ **Long-term automation** (scraping runs daily)
- ✅ **Reliability** (CSV fallback when scraping fails)
- ✅ **Flexibility** (admin can add/edit anytime)

**Total Investment:**
- **Time:** 3-4 weeks
- **Cost:** €6K-10K
- **ROI:** ⭐⭐⭐⭐⭐ **EXCELLENT**

---

## 📅 **IMPLEMENTATION PLAN**

### **Phase 4A: CSV Import (Week 1)**
- Day 1-2: CSV parser and validator
- Day 3-4: UI component
- Day 5: Testing and documentation
- **Deliverable:** Working CSV import tool

### **Phase 4B: Web Scraping (Week 2-3)**
- Week 2: VisitMalta scraper + cron job
- Week 3: Multi-source scrapers + deduplication
- **Deliverable:** Automated daily sync

### **Phase 4C: Admin Interface (Week 4)**
- Admin review dashboard
- Verify/edit/delete events
- Merge duplicates
- **Deliverable:** Complete admin tools

---

**Status:** READY TO IMPLEMENT ✅  
**Recommendation:** START WITH CSV (Week 1), ADD SCRAPING (Week 2-3)  
**Priority:** Phase 4 (after core features)
