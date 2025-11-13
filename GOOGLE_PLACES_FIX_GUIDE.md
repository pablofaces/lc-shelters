# 🔧 GOOGLE PLACES FIX GUIDE

**Goal:** Get Google Places data for all 1,977 bus stops  
**Current Coverage:** 10 stops (0.5%)  
**Target Coverage:** 1,977 stops (100%)  
**Time:** 2-4 hours

---

## 🔍 **CURRENT STATUS**

### **What We Have:**
- ✅ Edge Function (`google-places-enrich`) - **Working**
- ✅ Service class (`GooglePlacesEnrichmentService`) - **Working**
- ✅ Database columns - **Ready**
- ✅ Enrichment script - **Created**

### **What's Missing:**
- ❌ Google Places API Key not configured
- ❌ Only 10 of 1,977 stops have data (0.5%)

---

## 🎯 **THE PROBLEM**

**Root Cause:** Google Places API key is not set in Supabase environment variables.

**Evidence:**
```sql
Total stops: 1,977
With Google Place ID: 10 (0.5%)
With Google Rating: 7 (0.35%)
```

**Impact:**
- Impression calculation shows "google_places" as data source but it's not working
- Confidence scores are overstated
- Missing POI and business data

---

## ✅ **THE SOLUTION (3 Steps)**

### **Step 1: Get Google Places API Key** (10 minutes)

1. **Go to:** https://console.cloud.google.com/
2. **Create/Select Project:** "Pure Beginning Place" or similar
3. **Enable APIs:**
   - Places API (New)
   - Places API
   - Maps JavaScript API
4. **Create API Key:**
   - Go to: Credentials → Create Credentials → API Key
   - Copy the key
5. **Restrict API Key (Important!):**
   - Application restrictions: None (for server-side)
   - API restrictions: Select APIs
     - Places API (New)
     - Places API
     - Maps JavaScript API

**Cost:** Free tier includes:
- $200 credit per month
- ~28,000 Places API requests/month free
- We need ~2,000 requests (one-time)

---

### **Step 2: Configure API Key in Supabase** (5 minutes)

1. **Go to:** https://supabase.com/dashboard/project/dmejdxjbvzltxwrafdub/settings/functions
2. **Add Environment Variable:**
   - Name: `GOOGLE_PLACES_API_KEY`
   - Value: `your_api_key_here`
3. **Save**

**Note:** Edge Functions will now have access to the API key

---

### **Step 3: Run Enrichment** (2-4 hours)

**Option A: Run Script (Recommended)**
```bash
npx tsx enrich-google-places.ts
```

**What it does:**
- Fetches 100 unenriched stops at a time
- Calls Edge Function for each stop
- 2 second delay between requests (rate limiting)
- Shows progress and success rate

**Time:** ~2 hours for all 1,977 stops (2 sec/stop)

**Option B: Use Service Class**
```typescript
import { GooglePlacesEnrichmentService } from '@/services/GooglePlacesEnrichmentService';

const service = new GooglePlacesEnrichmentService();
await service.enrichAllUnprocessedStops(10, 2000);
```

---

## 📊 **EXPECTED RESULTS**

### **Before:**
```
Total stops: 1,977
With Google data: 10 (0.5%)
Success rate: 0.5%
```

### **After:**
```
Total stops: 1,977
With Google data: ~1,500-1,800 (75-90%)
Success rate: 75-90%
```

**Note:** Not all bus stops will be found in Google Places. Expected success rate: 75-90%

---

## 🎯 **WHY NOT 100%?**

**Google Places may not have data for:**
- Rural bus stops
- Newly installed stops
- Stops without clear landmarks
- Stops in areas with poor Google coverage

**This is normal and expected!**

---

## 💰 **COST ANALYSIS**

### **Google Places API Pricing:**
- **Nearby Search:** $32 per 1,000 requests
- **Place Details:** $17 per 1,000 requests

### **Our Usage:**
- **One-time enrichment:** 1,977 stops
- **Nearby Search:** 1,977 requests = $63
- **Place Details:** 0 requests (we use Nearby Search data)
- **Total:** ~$63

### **Free Tier:**
- **Monthly credit:** $200
- **Our cost:** $63
- **Remaining:** $137

**Result:** Completely free! ✅

---

## 🔄 **MAINTENANCE**

### **Monthly Refresh (Optional):**
```bash
# Re-enrich stops older than 30 days
npx tsx enrich-google-places.ts --refresh
```

**Cost:** ~$5-10/month (only updating changed data)

---

## 🧪 **TESTING PLAN**

### **Test 1: Single Stop**
```bash
# Test with one stop first
npx tsx enrich-google-places.ts --limit 1
```

**Expected:**
- Edge Function called successfully
- Stop updated with Google data
- Place ID, rating, photo URL saved

### **Test 2: Small Batch**
```bash
# Test with 10 stops
npx tsx enrich-google-places.ts --limit 10
```

**Expected:**
- 7-9 stops enriched successfully (70-90% success rate)
- 1-3 stops not found (normal)

### **Test 3: Full Enrichment**
```bash
# Enrich all stops
npx tsx enrich-google-places.ts
```

**Expected:**
- 1,500-1,800 stops enriched (75-90%)
- 200-500 stops not found (10-25%)
- Total time: ~2 hours

---

## 📈 **IMPACT ON IMPRESSIONS**

### **Before Fix:**
```
Data sources: 4 (passenger, osm, locality, google_places)
Actual sources: 2.5 (google_places not working)
Confidence: 90% (overstated)
```

### **After Fix:**
```
Data sources: 4 (all working)
Actual sources: 4
Confidence: 85-95% (accurate)
POI data: Available for 75-90% of stops
```

---

## 🎯 **WHAT GOOGLE PLACES PROVIDES**

### **For Each Stop:**
1. **Place ID** - Unique Google identifier
2. **Rating** - Google user rating (1-5 stars)
3. **Reviews Count** - Number of reviews
4. **Photo URL** - Latest photo of the stop
5. **Photo Attribution** - Photo credits
6. **Accurate Coordinates** - Google's precise location
7. **Google Maps Link** - Direct link to the stop

### **For Impressions:**
- **POI Density** - Nearby businesses and attractions
- **Area Activity** - Based on reviews and ratings
- **Location Quality** - Photo availability indicates visibility
- **User Engagement** - Review count indicates traffic

---

## ⚠️ **IMPORTANT NOTES**

### **Rate Limiting:**
- **2 second delay** between requests (required)
- **Don't run multiple scripts** simultaneously
- **Monitor API quota** in Google Cloud Console

### **API Key Security:**
- **Never commit** API key to git
- **Use environment variables** only
- **Restrict API key** to specific APIs
- **Monitor usage** for unexpected spikes

### **Error Handling:**
- **Some stops will fail** (normal)
- **Retry failed stops** after 24 hours
- **Log all errors** for analysis
- **Don't retry immediately** (rate limiting)

---

## 🚀 **QUICK START**

### **1. Get API Key** (10 min)
```
1. Go to: https://console.cloud.google.com/
2. Enable Places API
3. Create API Key
4. Copy key
```

### **2. Configure Supabase** (5 min)
```
1. Go to: Supabase → Settings → Edge Functions
2. Add: GOOGLE_PLACES_API_KEY = your_key
3. Save
```

### **3. Run Enrichment** (2 hours)
```bash
npx tsx enrich-google-places.ts
```

### **4. Verify** (2 min)
```sql
SELECT COUNT(*) FROM bus_stop_refs WHERE google_place_id IS NOT NULL;
-- Should be ~1,500-1,800
```

---

## ✅ **SUCCESS CRITERIA**

- [ ] Google Places API key obtained
- [ ] API key configured in Supabase
- [ ] Edge Function tested with 1 stop
- [ ] Batch enrichment tested with 10 stops
- [ ] Full enrichment completed
- [ ] 75-90% of stops have Google data
- [ ] Impressions show accurate data sources
- [ ] Confidence scores are honest

---

## 📊 **MONITORING**

### **Check Progress:**
```sql
-- Total enriched
SELECT COUNT(*) FROM bus_stop_refs WHERE google_place_id IS NOT NULL;

-- Enrichment rate
SELECT 
  COUNT(*) as total,
  COUNT(google_place_id) as enriched,
  ROUND(COUNT(google_place_id)::numeric / COUNT(*) * 100, 1) as percentage
FROM bus_stop_refs;

-- Recent enrichments
SELECT street_name, locality, google_rating, google_reviews_count
FROM bus_stop_refs
WHERE google_last_updated > NOW() - INTERVAL '1 hour'
ORDER BY google_last_updated DESC
LIMIT 10;
```

### **Check API Usage:**
1. Go to: https://console.cloud.google.com/apis/dashboard
2. Select: Places API
3. View: Quotas & System Limits
4. Monitor: Requests per day

---

## 🎉 **EXPECTED OUTCOME**

**After completing this guide:**
- ✅ 1,500-1,800 stops with Google Places data (75-90%)
- ✅ Accurate POI and business information
- ✅ Honest confidence scores
- ✅ Better impression calculations
- ✅ Photos for most stops
- ✅ Google Maps integration
- ✅ One-time cost: $0 (within free tier)

---

## 🚀 **READY TO START?**

**Next steps:**
1. Get Google Places API key
2. Configure in Supabase
3. Run enrichment script
4. Verify results

**Time:** 2-4 hours total  
**Cost:** $0 (free tier)  
**Impact:** HIGH - Real Google data for impressions

---

**Let's fix Google Places properly!** 🎯
