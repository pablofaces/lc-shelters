# 🎉 Events System - Implementation Plan

**Start Date:** November 12, 2025, 3:53 PM  
**Timeline:** 4 weeks  
**Budget:** €3,500  
**Expected ROI:** 3,329% in Year 1

---

## 🎯 **OBJECTIVE:**

Build an automated events intelligence system that:
1. Collects events from multiple sources (web scraping + manual)
2. Calculates event impact on bus stop impressions
3. Adjusts pricing based on event proximity and attendance
4. Provides competitive advantage through event-aware advertising

---

## 📊 **BUSINESS IMPACT:**

### **Revenue:**
```
Event-based pricing premium: 20-30%
High-impact events: 50+ per year
Average campaign value: €2,400
Additional revenue: €120,000/year

Investment: €3,500
ROI: 3,329%
```

### **Competitive Advantage:**
- First mover in Malta for event-aware outdoor advertising
- Data-driven pricing (vs. competitors' guesswork)
- Client confidence in ROI

---

## 🗓️ **4-WEEK TIMELINE:**

### **Week 1: Foundation** (Nov 12-19)
**Goal:** Database + Manual Entry + Basic Impact

**Tasks:**
1. Design events database schema
2. Create migration
3. Build CSV import tool
4. Create manual event entry UI
5. Build basic impact calculation
6. Test with sample events

**Deliverables:**
- Events database operational
- CSV import working
- Manual entry UI functional
- Impact calculation tested

**Effort:** 20-25 hours
**Cost:** €800-1,000

---

### **Week 2: Web Scraping** (Nov 19-26)
**Goal:** Automated Event Collection

**Tasks:**
1. Build VisitMalta scraper
2. Build ShowsHappening scraper
3. Build Entertainment.com.mt scraper
4. Research Facebook Events API
5. Create scraper orchestration
6. Test data quality

**Deliverables:**
- 3 working scrapers
- Automated daily sync
- Data validation
- Duplicate detection

**Effort:** 25-30 hours
**Cost:** €1,000-1,200

---

### **Week 3: Integration** (Nov 26-Dec 3)
**Goal:** Event-Adjusted Impressions

**Tasks:**
1. Integrate events into impression calculation
2. Build event calendar UI
3. Add event indicators to bus stop cards
4. Create event impact reports
5. Build admin review interface

**Deliverables:**
- Event-adjusted impressions
- Event calendar functional
- UI showing event impacts
- Admin can review/approve events

**Effort:** 20-25 hours
**Cost:** €800-1,000

---

### **Week 4: Polish & Deploy** (Dec 3-10)
**Goal:** Production Ready

**Tasks:**
1. End-to-end testing
2. Performance optimization
3. Documentation
4. Training materials
5. Production deployment
6. Monitoring setup

**Deliverables:**
- Production deployment
- User documentation
- Admin training
- Monitoring dashboard

**Effort:** 15-20 hours
**Cost:** €600-800

---

## 📋 **PHASE 1: DATABASE SCHEMA**

### **Events Table:**
```sql
CREATE TABLE events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  
  -- Basic Info
  name VARCHAR(255) NOT NULL,
  description TEXT,
  event_type VARCHAR(50) NOT NULL, -- festival, concert, sports, etc.
  category VARCHAR(50), -- cultural, music, sports, religious, etc.
  
  -- Location
  locality VARCHAR(100),
  venue_name VARCHAR(255),
  venue_address TEXT,
  lat DECIMAL(10, 8),
  lng DECIMAL(11, 8),
  
  -- Timing
  start_date TIMESTAMP NOT NULL,
  end_date TIMESTAMP NOT NULL,
  start_time TIME,
  end_time TIME,
  is_multi_day BOOLEAN DEFAULT false,
  
  -- Attendance
  expected_attendance INTEGER,
  attendance_source VARCHAR(50), -- estimated, ticket_sales, historical, etc.
  attendance_confidence DECIMAL(3, 2), -- 0.00 to 1.00
  
  -- Impact
  impact_radius_meters INTEGER DEFAULT 500,
  impact_multiplier DECIMAL(4, 2) DEFAULT 1.5, -- 1.5 = 50% boost
  peak_hours JSONB, -- [{start: "18:00", end: "22:00"}]
  
  -- Source
  source VARCHAR(50) NOT NULL, -- manual, visitmalta, showshappening, etc.
  source_url TEXT,
  source_id VARCHAR(255),
  
  -- Status
  status VARCHAR(20) DEFAULT 'pending', -- pending, approved, rejected, cancelled
  verified BOOLEAN DEFAULT false,
  verified_by UUID REFERENCES auth.users(id),
  verified_at TIMESTAMP,
  
  -- Metadata
  tags JSONB,
  images JSONB,
  ticket_url TEXT,
  organizer VARCHAR(255),
  
  -- Audit
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id)
);

-- Indexes
CREATE INDEX idx_events_dates ON events(start_date, end_date);
CREATE INDEX idx_events_locality ON events(locality);
CREATE INDEX idx_events_location ON events USING GIST(
  ll_to_earth(lat, lng)
);
CREATE INDEX idx_events_status ON events(status);
CREATE INDEX idx_events_source ON events(source);
```

### **Event Stop Impacts Table:**
```sql
CREATE TABLE event_stop_impacts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  
  event_id UUID REFERENCES events(id) ON DELETE CASCADE,
  bus_stop_id UUID REFERENCES bus_stop_refs(id) ON DELETE CASCADE,
  
  -- Impact Calculation
  distance_meters DECIMAL(10, 2),
  impact_score DECIMAL(4, 2), -- 0.00 to 5.00 (multiplier)
  impression_boost_pct INTEGER, -- Percentage increase
  
  -- Time-based
  affected_dates JSONB, -- Array of dates
  peak_hours JSONB, -- Hours with maximum impact
  
  -- Calculation Details
  calculation_method VARCHAR(50),
  calculated_at TIMESTAMP DEFAULT NOW(),
  
  -- Audit
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  
  UNIQUE(event_id, bus_stop_id)
);

-- Indexes
CREATE INDEX idx_event_impacts_event ON event_stop_impacts(event_id);
CREATE INDEX idx_event_impacts_stop ON event_stop_impacts(bus_stop_id);
CREATE INDEX idx_event_impacts_score ON event_stop_impacts(impact_score DESC);
```

### **Event Categories Reference:**
```sql
CREATE TABLE event_categories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(50) UNIQUE NOT NULL,
  display_name VARCHAR(100),
  icon VARCHAR(50),
  color VARCHAR(20),
  default_impact_multiplier DECIMAL(4, 2) DEFAULT 1.5,
  default_radius_meters INTEGER DEFAULT 500,
  description TEXT
);

-- Seed data
INSERT INTO event_categories (name, display_name, icon, color, default_impact_multiplier, default_radius_meters) VALUES
('festival', 'Festival', 'music', 'purple', 2.0, 1000),
('concert', 'Concert', 'music-note', 'pink', 1.8, 500),
('sports', 'Sports Event', 'trophy', 'blue', 1.6, 750),
('religious', 'Religious Event', 'church', 'gold', 1.7, 600),
('cultural', 'Cultural Event', 'palette', 'teal', 1.5, 500),
('market', 'Market/Fair', 'shopping-bag', 'green', 1.4, 400),
('parade', 'Parade', 'flag', 'red', 2.5, 1500),
('fireworks', 'Fireworks', 'sparkles', 'orange', 2.0, 800);
```

---

## 🔧 **PHASE 2: CSV IMPORT TOOL**

### **CSV Format:**
```csv
Name,Description,Type,Category,Locality,Venue,Start Date,End Date,Expected Attendance,Source
Malta Jazz Festival,Annual jazz festival,festival,music,Valletta,Pjazza Teatru Rjal,2025-07-15,2025-07-18,15000,manual
Notte Bianca,All-night cultural event,cultural,cultural,Valletta,Various,2025-10-04,2025-10-04,80000,manual
Malta Fireworks Festival,International fireworks,festival,cultural,Valletta,Grand Harbour,2025-04-28,2025-04-30,50000,manual
```

### **Import Service:**
```typescript
interface CSVEventRow {
  Name: string;
  Description?: string;
  Type: string;
  Category: string;
  Locality: string;
  Venue?: string;
  'Start Date': string;
  'End Date': string;
  'Expected Attendance'?: number;
  Source: string;
}

class EventImportService {
  async importFromCSV(file: File): Promise<ImportResult> {
    // Parse CSV
    // Validate data
    // Geocode venues
    // Insert into database
    // Calculate impacts
    // Return summary
  }
}
```

---

## 🌐 **PHASE 3: WEB SCRAPERS**

### **1. VisitMalta Scraper:**
```typescript
// URL: https://www.visitmalta.com/en/events
class VisitMaltaScraper {
  async scrapeEvents(): Promise<Event[]> {
    // Fetch events page
    // Parse event listings
    // Extract details
    // Geocode locations
    // Return structured data
  }
}
```

### **2. ShowsHappening Scraper:**
```typescript
// URL: https://www.showshappening.com/
class ShowsHappeningScraper {
  async scrapeEvents(): Promise<Event[]> {
    // Fetch events
    // Parse listings
    // Extract ticket sales data (if available)
    // Return events
  }
}
```

### **3. Entertainment.com.mt Scraper:**
```typescript
// URL: https://entertainment.com.mt/
class EntertainmentScraper {
  async scrapeEvents(): Promise<Event[]> {
    // Fetch events
    // Parse listings
    // Return events
  }
}
```

---

## 📊 **PHASE 4: IMPACT CALCULATION**

### **Algorithm:**
```typescript
interface EventImpact {
  eventId: string;
  busStopId: string;
  distanceMeters: number;
  impactScore: number;
  impressionBoostPct: number;
}

class EventImpactCalculator {
  calculateImpact(
    event: Event,
    busStop: BusStop
  ): EventImpact {
    // 1. Calculate distance
    const distance = calculateDistance(
      event.lat, event.lng,
      busStop.lat, busStop.lng
    );
    
    // 2. Check if within impact radius
    if (distance > event.impact_radius_meters) {
      return null; // No impact
    }
    
    // 3. Calculate distance decay
    const distanceDecay = 1 - (distance / event.impact_radius_meters);
    
    // 4. Calculate attendance factor
    const attendanceFactor = Math.log10(event.expected_attendance) / 5;
    
    // 5. Calculate base impact score
    const baseImpact = event.impact_multiplier * distanceDecay * attendanceFactor;
    
    // 6. Apply category multiplier
    const categoryMultiplier = getCategoryMultiplier(event.category);
    
    // 7. Final impact score
    const impactScore = baseImpact * categoryMultiplier;
    
    // 8. Convert to percentage boost
    const impressionBoostPct = Math.round((impactScore - 1) * 100);
    
    return {
      eventId: event.id,
      busStopId: busStop.id,
      distanceMeters: distance,
      impactScore,
      impressionBoostPct
    };
  }
}
```

---

## 🎨 **PHASE 5: UI COMPONENTS**

### **Event Calendar:**
```typescript
// Calendar view showing all events
// Filter by locality, category, date range
// Click event to see affected bus stops
// Admin can approve/reject events
```

### **Bus Stop Card Enhancement:**
```typescript
// Show event indicator if nearby event
// "🎉 Festival nearby: +50% impressions"
// Click to see event details
```

### **Event Impact Report:**
```typescript
// Show all bus stops affected by an event
// Sorted by impact score
// Export to CSV
```

---

## ✅ **SUCCESS METRICS:**

### **Week 1:**
- [ ] Database schema deployed
- [ ] CSV import working
- [ ] 10+ test events imported
- [ ] Impact calculation tested

### **Week 2:**
- [ ] 3 scrapers operational
- [ ] 50+ events collected automatically
- [ ] Daily sync working
- [ ] Data quality >90%

### **Week 3:**
- [ ] Event-adjusted impressions live
- [ ] Event calendar functional
- [ ] UI showing event impacts
- [ ] Admin review working

### **Week 4:**
- [ ] Production deployment
- [ ] Documentation complete
- [ ] Team trained
- [ ] Monitoring active

---

## 🚀 **STARTING NOW:**

**First Task:** Create events database schema

**Let's begin!** 🎯

