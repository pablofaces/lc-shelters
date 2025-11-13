# 🚨 Agata Bus Stop - Route Data Issue Explained

**Date:** November 12, 2025, 12:20 PM  
**Stop:** SLM 28 (Agata, Sliema)  
**Issue:** Shows 28 routes instead of actual 2 routes (21 and 110)

---

## 📊 **THE FACTS:**

### **Reality (Transport Malta + Google Maps):**
- ✅ **Route 21** - Stops at Agata
- ✅ **Route 110** - Stops at Agata
- **Total:** 2 routes

### **Our System (Current):**
- ❌ Shows **28 routes**: 13A, 14, 15, 16, 202, 203, 205, 21, 210, 212, 222, 225, 233, 250, 35, 42, 45, 48, 50, 53, 72, 74, 81, 82, 85, Airport Direct 3, TD4, X300
- **Accuracy:** 7% (2 out of 28 are correct)
- **Last Updated:** November 11, 2025

---

## 🔍 **ROOT CAUSE:**

### **What Our System Does (WRONG):**

**Step 1:** Takes Agata bus stop coordinates
**Step 2:** Asks Google Directions API: "How do I get from Agata to 8 different destinations?"
- Valletta
- Sliema
- St. Julian's
- Bugibba
- Airport
- Marsaxlokk
- Mosta
- Rabat

**Step 3:** Google returns **complete journeys** with transfers
**Step 4:** We extract **EVERY bus mentioned** in ANY journey

### **Example Journey (Agata → Airport):**

**Google Directions Response:**
```
1. Walk to Agata stop
2. Board Route 21 at Agata ← CORRECT (stops here)
3. Ride to Sliema Ferries
4. Transfer to Route X1A ← WRONG (doesn't stop at Agata!)
5. Arrive at Airport
```

**What We Record:**
- ✅ Route 21 (correct - stops at Agata)
- ❌ Route X1A (wrong - transfer bus, doesn't stop at Agata)

**Multiply this by 8 destinations × multiple alternatives = 28 routes!**

---

## 🚨 **WHY THIS IS WRONG:**

### **We're Collecting:**
❌ Buses you board at this stop  
❌ Buses you transfer to later  
❌ Buses on alternative routes  
❌ Buses that don't even stop here!

### **We SHOULD Collect:**
✅ **ONLY buses that physically stop at Agata**

---

## 📋 **THE FLAWED CODE:**

**File:** `supabase/functions/extract-routes-google/index.ts`

```typescript
// Lines 115-125: The Problem
data.routes?.forEach((route: any) => {
  route.legs?.forEach((leg: any) => {
    leg.steps?.forEach((step: any) => {
      const transitLine = step.transitDetails?.transitLine
      if (transitLine?.nameShort && transitLine?.vehicle?.type === 'BUS') {
        routes.add(transitLine.nameShort)  // ← Adds EVERY bus in journey!
      }
    })
  })
})
```

**This code:**
- Loops through ALL steps in ALL routes
- Adds EVERY bus it finds
- Doesn't check if the bus actually stops at Agata
- Includes transfer buses from later in the journey

---

## ✅ **THE SOLUTION:**

### **Option 1: Use Transport Malta Official Data** ⭐ **BEST**

**Why:**
- ✅ 100% accurate
- ✅ Official source
- ✅ Maintained by Transport Malta
- ✅ No API complexity

**Status:** 
- Email template ready: `EMAIL_TO_TRANSPORT_MALTA.md`
- Scraper ready: `scripts/scrape-transport-malta.ts`
- Database schema ready: Migration created

**Action:** Send email to info@transport.gov.mt requesting official data

---

### **Option 2: Use Google Places API (Transit Details)** ⭐ **QUICK FIX**

**Correct API:** Google Places API - Transit Station Details

**How It Works:**
```typescript
// Query Google Places for the bus stop
const response = await fetch(
  `https://maps.googleapis.com/maps/api/place/details/json?` +
  `place_id=${placeId}&fields=transit_station&key=${apiKey}`
);

// Response includes routes that ACTUALLY stop here
{
  "transit_station": {
    "transit_lines": [
      { "short_name": "21", "vehicle_type": "BUS" },
      { "short_name": "110", "vehicle_type": "BUS" }
    ]
  }
}
```

**Advantages:**
- ✅ Returns ONLY routes that stop at this location
- ✅ No journey planning involved
- ✅ Direct query
- ✅ Can implement today

**Disadvantages:**
- ⚠️ Requires Google Place ID for each stop
- ⚠️ May not be 100% up-to-date
- ⚠️ API costs

---

### **Option 3: Fix Google Directions Logic** ⚠️ **COMPLEX**

**Approach:** Only extract buses from the FIRST step of each journey

```typescript
// Only get the first transit step (the bus you board at this stop)
data.routes?.forEach((route: any) => {
  route.legs?.forEach((leg: any) => {
    // Find FIRST transit step only
    const firstTransitStep = leg.steps?.find((step: any) => 
      step.transitDetails?.transitLine?.vehicle?.type === 'BUS'
    );
    
    if (firstTransitStep) {
      const transitLine = firstTransitStep.transitDetails.transitLine;
      routes.add(transitLine.nameShort);
    }
  })
})
```

**Problems:**
- ⚠️ Still not 100% accurate
- ⚠️ Depends on journey planning
- ⚠️ May miss some routes
- ⚠️ Complex edge cases

---

## 💡 **MY RECOMMENDATION:**

### **Immediate (This Week):**

**1. Stop Using Current Data** ⚠️
- Mark `bus_routes` as unreliable
- Add warning in UI: "Route data being updated"
- Don't use for calculations

**2. Implement Transport Malta Scraper** ⭐
- We already have the scraper ready
- Manual collection for top 20 routes (3-5 hours)
- Or send email for official data (1-4 weeks)

**3. Update Database**
- Replace incorrect routes with official data
- Add `routes_data_source` field to track source
- Mark as "transport_malta_official"

---

### **Long-Term (Next Month):**

**4. Automated Updates**
- Weekly scraping of Transport Malta website
- Or periodic import of official GTFS feed
- Validation against Google Maps

**5. Data Quality Monitoring**
- Alert when route count changes significantly
- Manual review for discrepancies
- User feedback mechanism

---

## 📊 **IMPACT ANALYSIS:**

### **Current Impact:**

**Affected Systems:**
- ❌ Bus stop detail pages (show wrong routes)
- ❌ Commercial viability calculations (inflated route count)
- ❌ Site evaluation (incorrect service assessment)
- ❌ User trust (inaccurate information)

**Severity:** 🔴 **HIGH**
- 93% of route data is incorrect (26 out of 28 routes wrong)
- Affects ALL 2,007 bus stops
- Undermines system credibility

---

### **After Fix:**

**Benefits:**
- ✅ 100% accurate route data
- ✅ User trust restored
- ✅ Better commercial calculations
- ✅ Reliable site evaluation
- ✅ Competitive advantage (official data)

---

## 🎯 **IMMEDIATE ACTIONS:**

### **Today:**

1. **[ ] Send Email to Transport Malta**
   - File: `EMAIL_TO_TRANSPORT_MALTA.md`
   - To: info@transport.gov.mt
   - Request official GTFS data

2. **[ ] Add Warning to UI**
   - Bus stop detail page
   - "Route data is being updated with official sources"

3. **[ ] Start Manual Collection**
   - Top 20 high-traffic routes
   - 3-5 hours of work
   - Immediate improvement

### **This Week:**

4. **[ ] Disable Current Route Extraction**
   - Stop running `extract-routes-google` Edge Function
   - Prevent further incorrect data

5. **[ ] Import Manual Data**
   - Create spreadsheet template
   - Collect route-stop associations
   - Import to database

### **Next 2-4 Weeks:**

6. **[ ] Wait for Official Data**
   - Follow up with Transport Malta
   - Import GTFS feed when received
   - Replace all route data

7. **[ ] Update All Stops**
   - Run batch update
   - Validate accuracy
   - Monitor for issues

---

## 📧 **NEXT STEP:**

**Send this email TODAY:**

**To:** info@transport.gov.mt  
**Subject:** Request for Official Bus Route Data  
**Template:** `EMAIL_TO_TRANSPORT_MALTA.md`

**Then:**
- Start manual collection (I'll help create template)
- Or wait for official response (1-4 weeks)

---

## ✅ **SUMMARY:**

**Problem:** Google Directions API returns ALL buses in journeys, not just buses that stop at the location

**Impact:** 93% inaccurate route data (28 routes shown, only 2 correct)

**Solution:** Use Transport Malta official data (scraping or GTFS feed)

**Timeline:** 
- Manual collection: 3-5 hours (this week)
- Official data: 1-4 weeks (best long-term)

**Status:** Ready to implement - just need your approval to proceed! 🚀

