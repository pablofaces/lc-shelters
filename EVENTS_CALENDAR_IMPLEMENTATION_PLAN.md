# 📅 EVENTS CALENDAR INTEGRATION - IMPLEMENTATION PLAN

**Budget:** €3,000  
**Timeline:** 2-3 weeks  
**Impact:** Capture 10-30% traffic spikes from events  
**Priority:** 🟡 HIGH

---

## 🎯 **OBJECTIVE**

Integrate Malta's event calendar to capture traffic spikes caused by:
- Festivals and celebrations
- Concerts and entertainment
- Sports events
- Religious festas
- Markets and fairs
- Conferences and exhibitions

**Why Important:**
- Events can increase foot traffic by 50-300%
- Affects impression calculations significantly
- Enables event-based pricing
- Competitive advantage (most platforms ignore this)

---

## 📊 **DATA SOURCES**

### **1. VisitMalta (Primary)**
**URL:** https://www.visitmalta.com/en/events  
**Coverage:** Official tourism events  
**Data Quality:** ⭐⭐⭐⭐⭐ Excellent

**Event Types:**
- Festivals (Carnival, Isle of MTV, etc.)
- Cultural events
- Exhibitions
- Food festivals
- Historical celebrations

**Data Available:**
- ✅ Event name and description
- ✅ Date and time
- ✅ Location/venue
- ✅ Event type/category
- ⚠️ Expected attendance (sometimes)
- ✅ Images and details

**Scraping Method:** API or web scraping  
**Update Frequency:** Daily  
**Estimated Events:** ~200-300/year

---

### **2. ShowsHappening**
**URL:** https://www.showshappening.com  
**Coverage:** Entertainment and concerts  
**Data Quality:** ⭐⭐⭐⭐ Good

**Event Types:**
- Concerts (local and international)
- Theater performances
- Comedy shows
- DJ events
- Club nights

**Data Available:**
- ✅ Event name
- ✅ Date and time
- ✅ Venue
- ✅ Ticket prices
- ⚠️ Capacity (venue-based)
- ✅ Artist/performer info

**Scraping Method:** Web scraping  
**Update Frequency:** Daily  
**Estimated Events:** ~150-200/year

---

### **3. Malta Festa Calendar**
**URL:** Various local sources  
**Coverage:** Religious village festas  
**Data Quality:** ⭐⭐⭐ Fair

**Event Types:**
- Village festas (patron saints)
- Religious processions
- Band marches
- Fireworks displays

**Data Available:**
- ✅ Festa dates
- ✅ Village/locality
- ✅ Patron saint
- ⚠️ Expected attendance (estimate)

**Scraping Method:** Manual compilation + web scraping  
**Update Frequency:** Annually (festas are scheduled)  
**Estimated Events:** ~80-100/year

---

### **4. Sports Events**
**Sources:** Malta FA, local sports clubs  
**Coverage:** Football matches, marathons, etc.  
**Data Quality:** ⭐⭐⭐ Fair

**Event Types:**
- Football matches (Premier League)
- Marathons and runs
- Cycling events
- Water sports events

**Data Available:**
- ✅ Match/event schedule
- ✅ Venue (stadiums)
- ✅ Teams/participants
- ⚠️ Expected attendance

**Scraping Method:** API + web scraping  
**Update Frequency:** Weekly  
**Estimated Events:** ~200-300/year

---

### **5. Local Council Events**
**Sources:** Individual council websites  
**Coverage:** Community events  
**Data Quality:** ⭐⭐ Variable

**Event Types:**
- Community fairs
- Markets
- Local celebrations
- Public meetings

**Data Available:**
- ⚠️ Variable by council
- ✅ Basic event info
- ❌ Attendance rarely available

**Scraping Method:** Manual + automated where possible  
**Update Frequency:** Weekly  
**Estimated Events:** ~100-150/year

---

## 🗄️ **DATABASE SCHEMA**

```sql
-- Events table
CREATE TABLE events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Basic info
  name TEXT NOT NULL,
  description TEXT,
  event_type TEXT NOT NULL, -- festival, concert, sports, religious, market, etc.
  category TEXT, -- music, food, culture, sports, etc.
  
  -- Location
  location GEOGRAPHY(POINT),
  venue_name TEXT,
  locality TEXT,
  address TEXT,
  
  -- Timing
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ,
  duration_hours INTEGER,
  is_multi_day BOOLEAN DEFAULT false,
  
  -- Impact
  expected_attendance INTEGER,
  attendance_source TEXT, -- estimated, venue_capacity, historical, etc.
  affected_radius_meters INTEGER DEFAULT 500,
  impact_level TEXT, -- low, medium, high, very_high
  
  -- Source
  source TEXT NOT NULL, -- visitmalta, showshappening, festa_calendar, etc.
  source_url TEXT,
  source_id TEXT,
  
  -- Metadata
  image_url TEXT,
  ticket_price_min DECIMAL(10,2),
  ticket_price_max DECIMAL(10,2),
  is_free BOOLEAN DEFAULT false,
  requires_tickets BOOLEAN DEFAULT false,
  
  -- Status
  status TEXT DEFAULT 'confirmed', -- confirmed, cancelled, postponed
  last_verified TIMESTAMPTZ,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Indexes
  CONSTRAINT events_name_start_time_key UNIQUE (name, start_time)
);

-- Indexes for performance
CREATE INDEX idx_events_start_time ON events(start_time);
CREATE INDEX idx_events_location ON events USING GIST(location);
CREATE INDEX idx_events_locality ON events(locality);
CREATE INDEX idx_events_type ON events(event_type);
CREATE INDEX idx_events_source ON events(source);

-- Event impact on bus stops (pre-calculated for performance)
CREATE TABLE event_stop_impacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID REFERENCES events(id) ON DELETE CASCADE,
  stop_id UUID REFERENCES bus_stop_refs(id) ON DELETE CASCADE,
  
  -- Impact calculation
  distance_meters INTEGER NOT NULL,
  impact_multiplier DECIMAL(4,2) NOT NULL, -- 1.0 = no impact, 2.0 = double traffic
  
  -- Timestamps
  calculated_at TIMESTAMPTZ DEFAULT NOW(),
  
  CONSTRAINT event_stop_impacts_unique UNIQUE (event_id, stop_id)
);

CREATE INDEX idx_event_stop_impacts_event ON event_stop_impacts(event_id);
CREATE INDEX idx_event_stop_impacts_stop ON event_stop_impacts(stop_id);
```

---

## 🏗️ **ARCHITECTURE**

### **Component Structure:**

```
src/
├── scrapers/
│   ├── EventScraperService.ts          # Main orchestrator
│   ├── VisitMaltaScraper.ts            # VisitMalta scraper
│   ├── ShowsHappeningScraper.ts        # ShowsHappening scraper
│   ├── FestaCalendarScraper.ts         # Festa calendar
│   ├── SportsEventsScraper.ts          # Sports events
│   └── types.ts                         # Shared types
│
├── services/
│   ├── EventImpactService.ts           # Calculate event impact on stops
│   └── EventEnrichmentService.ts       # Enrich events with attendance estimates
│
├── utils/
│   ├── event-impact-calculator.ts      # Impact calculation logic
│   └── attendance-estimator.ts         # Estimate attendance from venue/type
│
└── jobs/
    ├── scrape-events.ts                # Daily scraping job
    └── calculate-event-impacts.ts      # Calculate impacts for upcoming events
```

---

## 💻 **IMPLEMENTATION DETAILS**

### **Phase 1: Database Setup (Day 1)**

```sql
-- Run migration to create tables
-- Add RLS policies
-- Create indexes
-- Set up triggers for updated_at
```

**Deliverable:** Database schema ready

---

### **Phase 2: Base Scraper Framework (Days 2-3)**

```typescript
// src/scrapers/types.ts
export interface ScrapedEvent {
  name: string;
  description?: string;
  eventType: string;
  startTime: Date;
  endTime?: Date;
  location?: {
    lat: number;
    lng: number;
  };
  venueName?: string;
  locality?: string;
  expectedAttendance?: number;
  source: string;
  sourceUrl?: string;
  imageUrl?: string;
}

// src/scrapers/EventScraperService.ts
export interface EventScraper {
  source: string;
  scrape(startDate: Date, endDate: Date): Promise<ScrapedEvent[]>;
}

export class EventScraperService {
  private scrapers: EventScraper[];
  
  constructor() {
    this.scrapers = [
      new VisitMaltaScraper(),
      new ShowsHappeningScraper(),
      new FestaCalendarScraper(),
      new SportsEventsScraper()
    ];
  }
  
  async scrapeAll(startDate: Date, endDate: Date): Promise<ScrapedEvent[]> {
    const results = await Promise.allSettled(
      this.scrapers.map(scraper => scraper.scrape(startDate, endDate))
    );
    
    const events: ScrapedEvent[] = [];
    for (const result of results) {
      if (result.status === 'fulfilled') {
        events.push(...result.value);
      } else {
        console.error(`Scraper failed:`, result.reason);
      }
    }
    
    return events;
  }
  
  async upsertEvents(events: ScrapedEvent[]): Promise<void> {
    // Deduplicate and upsert to database
    for (const event of events) {
      await supabase.from('events').upsert({
        name: event.name,
        description: event.description,
        event_type: event.eventType,
        start_time: event.startTime.toISOString(),
        end_time: event.endTime?.toISOString(),
        location: event.location ? `POINT(${event.location.lng} ${event.location.lat})` : null,
        venue_name: event.venueName,
        locality: event.locality,
        expected_attendance: event.expectedAttendance,
        source: event.source,
        source_url: event.sourceUrl,
        image_url: event.imageUrl,
        updated_at: new Date().toISOString()
      }, {
        onConflict: 'name,start_time'
      });
    }
  }
}
```

**Deliverable:** Base framework with scraper interface

---

### **Phase 3: Individual Scrapers (Days 4-8)**

#### **3.1 VisitMalta Scraper**

```typescript
export class VisitMaltaScraper implements EventScraper {
  source = 'visitmalta';
  
  async scrape(startDate: Date, endDate: Date): Promise<ScrapedEvent[]> {
    // Option 1: Check for API
    // Option 2: Use Puppeteer to scrape
    
    const browser = await puppeteer.launch();
    const page = await browser.newPage();
    
    await page.goto('https://www.visitmalta.com/en/events');
    
    // Extract events from page
    const events = await page.evaluate(() => {
      const eventElements = document.querySelectorAll('.event-card');
      return Array.from(eventElements).map(el => ({
        name: el.querySelector('.event-title')?.textContent,
        date: el.querySelector('.event-date')?.textContent,
        location: el.querySelector('.event-location')?.textContent,
        // ... more fields
      }));
    });
    
    await browser.close();
    
    return this.parseEvents(events);
  }
  
  private parseEvents(rawEvents: any[]): ScrapedEvent[] {
    // Parse and normalize data
    return rawEvents.map(raw => ({
      name: raw.name,
      eventType: this.categorizeEvent(raw),
      startTime: this.parseDate(raw.date),
      // ... more parsing
      source: this.source
    }));
  }
}
```

**Deliverable:** VisitMalta scraper working

---

#### **3.2 ShowsHappening Scraper**

```typescript
export class ShowsHappeningScraper implements EventScraper {
  source = 'showshappening';
  
  async scrape(startDate: Date, endDate: Date): Promise<ScrapedEvent[]> {
    // Similar structure to VisitMalta
    // Focus on entertainment events
    // Extract venue capacity for attendance estimates
  }
}
```

**Deliverable:** ShowsHappening scraper working

---

#### **3.3 Festa Calendar Scraper**

```typescript
export class FestaCalendarScraper implements EventScraper {
  source = 'festa_calendar';
  
  // Pre-compiled festa dates (they're scheduled annually)
  private festaSchedule = [
    { locality: 'Valletta', patron: 'St. Paul', date: '2025-02-10', attendance: 5000 },
    { locality: 'Mosta', patron: 'St. Mary', date: '2025-08-15', attendance: 15000 },
    // ... all festas
  ];
  
  async scrape(startDate: Date, endDate: Date): Promise<ScrapedEvent[]> {
    // Filter festas by date range
    // Add location data
    // Return structured events
  }
}
```

**Deliverable:** Festa calendar integrated

---

#### **3.4 Sports Events Scraper**

```typescript
export class SportsEventsScraper implements EventScraper {
  source = 'sports_events';
  
  async scrape(startDate: Date, endDate: Date): Promise<ScrapedEvent[]> {
    // Scrape Malta FA website
    // Get match schedules
    // Estimate attendance by stadium capacity and teams
  }
}
```

**Deliverable:** Sports events scraper working

---

### **Phase 4: Event Impact Calculator (Days 9-11)**

```typescript
// src/utils/event-impact-calculator.ts

export interface EventImpact {
  multiplier: number; // 1.0 = no impact, 2.0 = double traffic
  affectedRadius: number; // meters
  confidence: number; // 0-1
}

export function calculateEventImpact(
  event: Event,
  stop: BusStop
): EventImpact {
  // Calculate distance from event to stop
  const distance = calculateDistance(event.location, stop.location);
  
  // Base impact by event type
  const baseImpact = getBaseImpact(event.eventType, event.expectedAttendance);
  
  // Distance decay (exponential)
  const distanceDecay = Math.exp(-distance / event.affectedRadius);
  
  // Time-based adjustment (events affect hours before/during/after)
  const timeAdjustment = getTimeAdjustment(event.startTime, event.duration);
  
  // Final multiplier
  const multiplier = 1.0 + (baseImpact * distanceDecay * timeAdjustment);
  
  return {
    multiplier: Math.max(1.0, multiplier),
    affectedRadius: event.affectedRadius,
    confidence: calculateConfidence(event)
  };
}

function getBaseImpact(eventType: string, attendance?: number): number {
  // Impact factors by event type
  const typeFactors = {
    'festival': 2.0,      // Major festivals double traffic
    'concert': 1.5,       // Concerts increase by 50%
    'sports': 1.3,        // Sports events +30%
    'religious': 1.8,     // Festas +80%
    'market': 1.2,        // Markets +20%
    'conference': 1.1     // Conferences +10%
  };
  
  let impact = typeFactors[eventType] || 1.0;
  
  // Scale by attendance if available
  if (attendance) {
    if (attendance > 10000) impact *= 1.5;
    else if (attendance > 5000) impact *= 1.3;
    else if (attendance > 1000) impact *= 1.1;
  }
  
  return impact - 1.0; // Return additional impact (0 = no impact)
}
```

**Deliverable:** Event impact calculation logic

---

### **Phase 5: Integration with Impressions (Days 12-13)**

```typescript
// Update src/calculations/stop-impressions-complete.ts

export async function calculateCompleteStopImpressions(
  stop: BusStopData,
  locality: LocalityTourismData,
  month?: Month,
  date?: Date
): CompleteImpressionBreakdown {
  // ... existing calculation ...
  
  // Get events affecting this stop
  const events = await getActiveEvents(stop.id, date || new Date());
  
  // Calculate event impact multiplier
  let eventMultiplier = 1.0;
  for (const event of events) {
    const impact = calculateEventImpact(event, stop);
    eventMultiplier *= impact.multiplier;
  }
  
  // Apply event multiplier to impressions
  const adjusted_total = total * eventMultiplier;
  
  return {
    ...breakdown,
    total: adjusted_total,
    event_multiplier: eventMultiplier,
    active_events: events.map(e => e.name)
  };
}
```

**Deliverable:** Events integrated into impression calculations

---

### **Phase 6: Scheduled Jobs (Days 14-15)**

```typescript
// src/jobs/scrape-events.ts

export async function dailyEventScrape() {
  console.log('Starting daily event scrape...');
  
  const scraper = new EventScraperService();
  
  // Scrape next 90 days
  const startDate = new Date();
  const endDate = new Date();
  endDate.setDate(endDate.getDate() + 90);
  
  const events = await scraper.scrapeAll(startDate, endDate);
  console.log(`Scraped ${events.length} events`);
  
  await scraper.upsertEvents(events);
  console.log('Events updated in database');
  
  // Calculate impacts for upcoming events
  await calculateEventImpacts();
}

// Schedule with cron or similar
// Run daily at 2am
```

**Deliverable:** Automated scraping job

---

## 💰 **BUDGET BREAKDOWN**

| Item | Cost | Details |
|------|------|---------|
| **Development** | €2,000 | 10 days @ €200/day |
| **Puppeteer/Scraping Tools** | €200 | Proxies, captcha solving if needed |
| **Testing & QA** | €300 | 1.5 days testing |
| **Documentation** | €200 | 1 day documentation |
| **Contingency** | €300 | Buffer for issues |
| **TOTAL** | **€3,000** | |

---

## 📅 **TIMELINE**

| Week | Tasks | Deliverables |
|------|-------|--------------|
| **Week 1** | Database + Framework + VisitMalta | Schema ready, 1 scraper working |
| **Week 2** | Other scrapers + Impact calculator | All scrapers working, impact logic |
| **Week 3** | Integration + Jobs + Testing | Full integration, automated |

**Total:** 3 weeks

---

## 🎯 **SUCCESS CRITERIA**

### **Functional:**
- ✅ Scrape 500+ events per year
- ✅ Update daily automatically
- ✅ Calculate impact on nearby stops
- ✅ Integrate with impression calculations
- ✅ Handle errors gracefully

### **Performance:**
- ✅ Scraping completes in <10 minutes
- ✅ Impact calculation <100ms per stop
- ✅ No impact on page load times

### **Accuracy:**
- ✅ 90%+ event capture rate
- ✅ Reasonable attendance estimates
- ✅ Accurate location data

---

## 📊 **EXPECTED IMPACT**

### **Accuracy Improvement:**
- Events can cause 50-300% traffic spikes
- Currently missing this entirely
- Expected +5-10% overall accuracy
- Much higher accuracy during events

### **Business Value:**
- **Event-based pricing:** Charge premium during major events
- **Campaign planning:** Help clients target events
- **Competitive advantage:** Unique feature in market

---

## ⚠️ **RISKS & MITIGATION**

### **Risk 1: Website Changes**
**Problem:** Scrapers break when websites update  
**Mitigation:**
- Monitor scraper health daily
- Alert on failures
- Fallback to manual updates
- Build scrapers to be resilient

### **Risk 2: Rate Limiting**
**Problem:** Too many requests get blocked  
**Mitigation:**
- Respect robots.txt
- Add delays between requests
- Use proxies if needed
- Cache results

### **Risk 3: Data Quality**
**Problem:** Inaccurate attendance estimates  
**Mitigation:**
- Use conservative estimates
- Mark confidence levels
- Validate against historical data
- Allow manual corrections

---

## 🚀 **NEXT STEPS**

### **If Approved:**

**Week 1:**
1. Set up database schema
2. Build base scraper framework
3. Implement VisitMalta scraper
4. Test with sample events

**Week 2:**
5. Implement remaining scrapers
6. Build impact calculator
7. Test impact calculations

**Week 3:**
8. Integrate with impressions
9. Set up automated jobs
10. Full testing and documentation

---

## ❓ **DECISION NEEDED**

**Budget:** €3,000  
**Timeline:** 3 weeks  
**Impact:** +5-10% accuracy, event-based pricing capability

**Approve to proceed?**

- ✅ **YES** - Start Week 1 immediately
- ⏸️ **DEFER** - Revisit after Phase 0 complete
- ❌ **NO** - Focus on other priorities

**What's your decision?**
