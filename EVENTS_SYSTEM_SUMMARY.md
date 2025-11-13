# Events System - Quick Summary

## YES - Full Event Calendar System

### 🎯 **What We'll Build:**

1. **Event Calendar** ✅
   - Filterable by locality, date, type
   - Shows all events across Malta
   - Admin can verify/edit events

2. **Impact Analysis** ✅
   - Location (coordinates, distance to stops)
   - Projected visitors (from Facebook attending count, ticket sales)
   - Impact on impressions (distance-based calculation)
   - CPM adjustments (up to 30% boost during events)
   - Time-based analysis (peak hours, duration)

3. **Multi-Source Data** ✅
   - **VisitMalta.com** - Official tourism events
   - **Facebook Events API** - Community events + attending counts
   - **Entertainment.com.mt** - Nightlife, concerts
   - **ShowsHappening.com** - Ticketed events (ticket sales = attendance)
   - **Local councils** - Community events
   - **Sports organizations** - Matches, marathons

---

## 📊 **Key Features:**

### **Event Data Captured:**
- Name, type, description
- Location (venue + coordinates)
- Date & time (start/end)
- **Expected attendance** (from Facebook, tickets, estimates)
- Impact radius (300m to 2000m based on size)
- Pedestrian multiplier (1.2x to 2.5x)
- CPM boost percentage (10% to 30%)

### **Impact Calculation:**
```
Distance-based impact score (0.0 to 1.0)
↓
Pedestrian boost = base × (1 + impact × 0.5)
↓
Additional impressions = extra pedestrians × 5 seconds
↓
CPM adjustment = base CPM × (1 + impact × 0.3)
```

### **Example:**
```
Event: Isle of MTV (Floriana)
- Expected attendance: 50,000
- Impact radius: 2,000m
- Bus stop 500m away:
  - Base pedestrians: 2,000/day
  - Event boost: 3,000/day (+50%)
  - Base CPM: €8.50
  - Event CPM: €11.05 (+30%)
```

---

## 🌐 **Data Sources:**

### **Primary (Malta-Specific):**
1. ✅ **VisitMalta.com** - Web scraping (festivals, cultural)
2. ✅ **Facebook Events** - API (attending counts!)
3. ✅ **Entertainment.com.mt** - Web scraping (nightlife)
4. ✅ **ShowsHappening.com** - Web scraping (ticket sales)
5. ✅ **Local councils** - Web scraping (community events)
6. ✅ **Sports Malta** - Web scraping (matches, marathons)

### **Secondary (International):**
7. ✅ **Eventbrite** - API (international events in Malta)
8. ✅ **Google Calendar** - API (public calendars)

---

## 🗄️ **Database Tables:**

### **events**
- Basic info (name, type, description)
- Location (venue, coordinates, locality)
- Timing (start/end dates, recurring)
- Scale (expected/actual attendance, scale category)
- Impact (radius, pedestrian multiplier, CPM boost)
- Source (data_source, source_url, source_event_id)

### **event_stop_impact**
- Links events to affected bus stops
- Distance-based impact score
- Calculated metrics (boosted pedestrians, CPM adjustment)
- Temporal (impact start/end dates)

### **event_categories**
- Predefined categories with default multipliers
- Festival: 2.0x, Concert: 1.8x, Sports: 1.7x, etc.

---

## 🔄 **Automation:**

### **Daily Cron Job:**
1. Scrape all sources (VisitMalta, Facebook, etc.)
2. Deduplicate events (same name + date + venue)
3. Geocode venues to coordinates
4. Estimate attendance if not provided
5. Calculate impact on nearby bus stops
6. Update CPM adjustments in database

### **Real-Time:**
- When viewing bus stop detail, show active events
- Display event-adjusted CPM and impressions
- Show event calendar for locality

---

## 💰 **Business Value:**

### **For Advertisers:**
- See event-boosted locations
- Plan campaigns around major events
- Justify premium pricing during events

### **For Platform:**
- Dynamic pricing based on events
- Accurate impression forecasting
- Competitive advantage (no one else has this)

### **Example Use Case:**
```
Advertiser wants to promote restaurant during Malta Jazz Festival
↓
System shows:
- 15 bus stops within 500m of festival
- Expected 10,000 attendees
- CPM boost: +25% during festival
- Total impressions: 2.5M over 3 days
↓
Advertiser books premium spots, pays premium rate
```

---

## ⏱️ **Implementation Timeline:**

### **Phase 4A: Basic Events (Week 1-2)**
- Database schema
- VisitMalta scraper
- Basic event calendar UI
- Manual event entry

### **Phase 4B: Impact Calculation (Week 3)**
- Distance-based impact algorithm
- CPM adjustment calculation
- Integration with bus stop metrics

### **Phase 4C: Multi-Source (Week 4)**
- Facebook Events API
- Entertainment.com.mt scraper
- ShowsHappening scraper
- Deduplication logic

### **Phase 4D: Automation (Week 5)**
- Daily cron job
- Auto-geocoding
- Attendance estimation
- Admin verification UI

**Total: 5 weeks**
**Cost: €10K-15K**
**Priority: Phase 4 (after core features)**

---

## 🎯 **Recommendation:**

**YES - Build this system!**

**Why:**
1. ✅ Unique competitive advantage
2. ✅ Justifies premium pricing
3. ✅ Data sources are available (Facebook API, web scraping)
4. ✅ High business value for advertisers
5. ✅ Malta is small (manageable event volume)

**When:**
- **Phase 4** (after configuration, validation, NSO data)
- Estimated start: 6-8 weeks from now
- Estimated completion: 11-13 weeks from now

**Priority: MEDIUM-HIGH**
- Not critical for MVP
- But very valuable for commercial launch
- Differentiates from competitors

---

**Full technical design:** See `EVENTS_SYSTEM_DESIGN.md` (will create separately)
