# 🗺️ Google Places API Integration - Complete Guide

## 📊 Overview

The Google Places API integration enriches bus stop data with real-world information from Google Maps, including photos, ratings, and accurate coordinates.

---

## 🎯 What Data Is Collected?

### **Data Fetched from Google Places API:**

| Field | Type | Description | Example |
|-------|------|-------------|---------|
| **`google_place_id`** | String | Unique Google Places identifier | `ChIJN1t_tDeuEmsRUsoyG83frY4` |
| **`google_photo_url`** | String (URL) | Latest photo of the bus stop | `https://maps.googleapis.com/maps/api/place/photo?maxwidth=800&photo_reference=...` |
| **`google_photo_attribution`** | String (HTML) | Photo credit/attribution | `<a href="...">Photo by John Doe</a>` |
| **`google_rating`** | Number (1-5) | Average user rating | `4.2` |
| **`google_reviews_count`** | Integer | Number of reviews | `127` |
| **`google_maps_link`** | String (URL) | Direct link to Google Maps | `https://www.google.com/maps/place/?q=place_id:ChIJ...` |
| **`google_last_updated`** | Timestamp | Last enrichment date | `2025-11-06T14:30:00Z` |
| **`lat` / `lng`** | Coordinates | Updated to Google's accurate coordinates | `35.8989, 14.5146` |

---

## 🔍 How It Works - Step by Step

### **Step 1: Search for Bus Stop (5 Strategies)**

The Edge Function tries **5 different search strategies** to find the bus stop in Google Places:

#### **Strategy 1: Name + Bus Station Type**
```
Search: "Valletta" + type:bus_station + radius:150m
```
- Most accurate when stop name matches Google's data
- Searches within 150 meters of coordinates

#### **Strategy 2: Name + Transit Station Type**
```
Search: "Valletta" + type:transit_station + radius:150m
```
- Broader category that includes bus stops
- Fallback if bus_station type doesn't work

#### **Strategy 3: Location + Bus Station Type**
```
Search: location:(35.8989, 14.5146) + type:bus_station + radius:100m
```
- Searches by coordinates only
- Useful when stop name doesn't match Google's naming

#### **Strategy 4: Location + Transit Station Type**
```
Search: location:(35.8989, 14.5146) + type:transit_station + radius:100m
```
- Even broader location-based search

#### **Strategy 5: Keyword Search**
```
Search: "Valletta bus stop" + radius:150m
```
- Last resort using keyword matching
- Filters results for bus-related places

**Result:** The function uses the **first successful match** from these strategies.

---

### **Step 2: Fetch Place Details**

Once a bus stop is found, the function retrieves:

1. **Photos:**
   - Gets the **latest photo** (first in array)
   - Constructs photo URL with 800px max width
   - Extracts attribution HTML

2. **Ratings:**
   - Average rating (1-5 stars)
   - Total number of reviews

3. **Coordinates:**
   - Google's accurate GPS coordinates
   - Often more precise than original data

4. **Place ID:**
   - Unique identifier for future lookups
   - Used to generate Google Maps link

---

### **Step 3: Update Database**

All data is saved to the `bus_stop_refs` table:

```sql
UPDATE bus_stop_refs SET
  google_place_id = 'ChIJ...',
  google_photo_url = 'https://maps.googleapis.com/...',
  google_photo_attribution = '<a href="...">Photo by...</a>',
  google_rating = 4.2,
  google_reviews_count = 127,
  google_maps_link = 'https://www.google.com/maps/place/?q=place_id:...',
  google_last_updated = '2025-11-06T14:30:00Z',
  lat = 35.8989,  -- Updated to Google's coordinates
  lng = 14.5146   -- Updated to Google's coordinates
WHERE id = 'bus-stop-id';
```

---

## 💾 Where Is Data Stored?

### **Database Table: `bus_stop_refs`**

All Google Places data is stored directly in the main bus stop table:

```typescript
interface BusStopRef {
  id: string
  street_name: string
  locality: string
  lat: number  // ← Updated by Google Places
  lng: number  // ← Updated by Google Places
  
  // Google Places fields
  google_place_id: string | null
  google_photo_url: string | null
  google_photo_attribution: string | null
  google_rating: number | null
  google_reviews_count: number | null
  google_maps_link: string | null
  google_last_updated: string | null
  
  // ... other fields
}
```

**No separate table** - all data is integrated into the existing bus stop records.

---

## 🎨 Where Is Data Displayed?

### **1. Bus Stop Detail Page** (`/app/bus-stops/:id`)

#### **Hero Photo Section:**
```tsx
{busStop.google_photo_url && (
  <Card className="overflow-hidden">
    <div className="relative h-64 md:h-96">
      <img src={busStop.google_photo_url} alt="Bus Stop" />
      
      {/* Overlay with rating */}
      <div className="absolute bottom-0 left-0 right-0">
        <div className="flex items-center justify-between">
          <div>
            <p>Latest Photo from Google Places</p>
            <p>Updated {busStop.google_last_updated}</p>
          </div>
          
          {/* Rating badge */}
          {busStop.google_rating && (
            <div className="flex items-center gap-2">
              <span>⭐</span>
              <span>{busStop.google_rating}</span>
              <span>({busStop.google_reviews_count})</span>
            </div>
          )}
        </div>
      </div>
    </div>
  </Card>
)}
```

**Visual Example:**
```
┌─────────────────────────────────────────┐
│                                         │
│     [Bus Stop Photo - 800px wide]      │
│                                         │
│  ┌───────────────────────────────────┐ │
│  │ Latest Photo from Google Places   │ │
│  │ Updated 06/11/2025                │ │
│  │                    ⭐ 4.2 (127)   │ │
│  └───────────────────────────────────┘ │
└─────────────────────────────────────────┘
```

#### **Google Maps Link:**
If `google_maps_link` exists, a button/link is shown to open the location in Google Maps.

---

### **2. Bus Stop List Page** (`/app/bus-stops`)

Google Places data can be used for:
- **Filtering:** Show only stops with photos
- **Sorting:** Sort by rating
- **Visual indicators:** Badge showing stops with Google data

---

### **3. Commercial Viability Scoring**

Google Places data contributes to commercial viability scoring:

```typescript
// Example: Higher ratings indicate better maintained stops
const maintenanceScore = busStop.google_rating 
  ? (busStop.google_rating / 5) * 100 
  : 50; // Default if no rating

// Photos indicate visibility and prominence
const visibilityBonus = busStop.google_photo_url ? 10 : 0;
```

---

## 🚀 How to Trigger Enrichment

### **Method 1: Manual Refresh (Per Bus Stop)**

On the **Bus Stop Detail page**, click the **"Refresh Data"** button:

```typescript
const handleRefreshData = async () => {
  // Step 1: OSM Enrichment
  await supabase.functions.invoke('osm-enrich', { ... })
  
  // Step 2: Google Places Enrichment
  await supabase.functions.invoke('google-places-enrich', {
    body: {
      site_id: busStopId,
      latitude: busStop.lat,
      longitude: busStop.lng,
      stop_name: busStop.street_name
    }
  })
  
  // Reload page to show new data
  window.location.reload()
}
```

**User Flow:**
1. Navigate to bus stop detail page
2. Click "Refresh Data" button
3. Wait 5-10 seconds
4. Page reloads with new photo and rating

---

### **Method 2: Batch Enrichment (All Stops)**

Using `GooglePlacesEnrichmentService`:

```typescript
import { GooglePlacesEnrichmentService } from '@/services/GooglePlacesEnrichmentService'

const service = new GooglePlacesEnrichmentService()

// Enrich all unenriched stops
const result = await service.enrichAllUnprocessedStops(
  10,    // Batch size (10 stops at a time)
  2000   // Delay between batches (2 seconds)
)

console.log(`Enriched ${result.successful} stops`)
console.log(`Failed: ${result.failed}`)
console.log(`Skipped: ${result.skipped}`)
```

**Filters stops where `google_place_id IS NULL`**

---

### **Method 3: Scheduled Job**

Using `GooglePlacesEnrichmentJobService`:

```typescript
import { GooglePlacesEnrichmentJobService } from '@/services/GooglePlacesEnrichmentJobService'

const jobService = new GooglePlacesEnrichmentJobService()

// Start background job
await jobService.startJob({
  batchSize: 20,
  delayBetweenBatches: 3000,
  maxRetries: 2
})

// Monitor progress
const status = await jobService.getJobStatus()
console.log(`Progress: ${status.progress}%`)
```

---

## 📈 Statistics & Monitoring

### **Get Enrichment Statistics:**

```typescript
const service = new GooglePlacesEnrichmentService()
const stats = await service.getEnrichmentStats()

console.log(stats)
// {
//   total_stops: 500,
//   enriched_stops: 342,
//   unenriched_stops: 158,
//   enrichment_rate: 68,
//   average_rating: 4.1,
//   stops_with_photos: 298
// }
```

### **Check If Stop Is Enriched:**

```typescript
const isEnriched = await service.isStopEnriched('bus-stop-id')
// Returns: true if google_place_id exists
```

---

## 💰 API Costs & Rate Limits

### **Google Places API Pricing (as of 2024):**

| API Call | Cost per Request | Monthly Free Tier |
|----------|------------------|-------------------|
| **Nearby Search** | $0.032 | $200 credit (~6,250 requests) |
| **Place Photo** | $0.007 | Included in free tier |

### **Cost Calculation:**

For **500 bus stops**:
- 5 search attempts per stop (max) = 2,500 API calls
- Cost: 2,500 × $0.032 = **$80**
- With free tier: **$0** (within $200 credit)

**Recommendation:** Enrich stops **once per month** to stay within free tier.

---

## 🔒 Security & Best Practices

### **1. API Key Security:**
✅ **Stored in Supabase Edge Function secrets** (not in code)  
✅ **Never exposed to client-side**  
✅ **Restricted by IP/domain in Google Cloud Console**

### **2. Rate Limiting:**
```typescript
// Built-in delay between batches
await service.enrichAllUnprocessedStops(
  10,    // Small batch size
  2000   // 2 second delay
)
```

### **3. Error Handling:**
```typescript
// Non-critical errors don't fail the whole process
if (googleError) {
  console.warn('Google Places enrichment failed (non-critical)')
  // Continue with other enrichments
}
```

### **4. Data Freshness:**
- **Update frequency:** Once per month
- **Check `google_last_updated` field** before re-enriching
- **Skip recently updated stops** to save API calls

---

## 🐛 Troubleshooting

### **Problem: No photo found**

**Possible Causes:**
1. Bus stop doesn't exist in Google Places
2. No photos uploaded by users
3. Search strategies didn't find the stop

**Solution:**
- Check `google_place_id` - if NULL, stop wasn't found
- Verify coordinates are accurate
- Try different stop name variations

---

### **Problem: Wrong bus stop matched**

**Possible Causes:**
1. Multiple bus stops at same location
2. Stop name doesn't match Google's naming
3. Coordinates are inaccurate

**Solution:**
- Update stop name to match Google Maps
- Improve coordinate accuracy
- Manually verify `google_place_id` in Google Maps

---

### **Problem: API key not working**

**Check:**
```bash
# List secrets in Supabase
supabase secrets list --project-ref dmejdxjbvzltxwrafdub

# Should show:
# GOOGLE_PLACES_API_KEY
```

**Verify in Google Cloud Console:**
1. API key is enabled
2. Places API (New) is enabled
3. No restrictions blocking Supabase IPs

---

## 📊 Data Quality Metrics

### **Expected Results:**

| Metric | Target | Actual (Your Data) |
|--------|--------|-------------------|
| **Stops Found** | 70-80% | Check with `getEnrichmentStats()` |
| **Stops with Photos** | 50-60% | Check with `getEnrichmentStats()` |
| **Average Rating** | 3.5-4.5 | Check with `getEnrichmentStats()` |
| **Coordinate Accuracy** | ±10 meters | Google's data is typically more accurate |

---

## 🎯 Summary

### **What Google Places Provides:**
✅ **Real-world photos** of bus stops  
✅ **User ratings and reviews** (1-5 stars)  
✅ **Accurate GPS coordinates** (often better than source data)  
✅ **Google Maps integration** (direct links)  
✅ **Place verification** (confirms stop exists)

### **Where It's Stored:**
📦 **Database:** `bus_stop_refs` table (8 new columns)  
📦 **No separate tables** - integrated into existing structure

### **Where It's Displayed:**
🖼️ **Bus Stop Detail Page:** Hero photo with rating overlay  
🗺️ **Google Maps Link:** Direct navigation button  
📊 **Commercial Viability:** Contributes to scoring algorithm

### **How to Use:**
1. **Manual:** Click "Refresh Data" on bus stop detail page
2. **Batch:** Use `GooglePlacesEnrichmentService` for bulk processing
3. **Scheduled:** Use `GooglePlacesEnrichmentJobService` for background jobs

### **Cost:**
💰 **Free tier:** $200/month (~6,250 requests)  
💰 **500 stops:** ~$80 (within free tier)  
💰 **Recommendation:** Enrich once per month

---

**The Google Places integration is now active and ready to use!** 🎉
