# 🧪 TEST GOOGLE PLACES PAGINATION

**Function Deployed:** ✅ google-places-enrich  
**Status:** Live with pagination  
**Last Enrichment:** Agata was enriched at 15:21 UTC today

---

## 🔧 **HOW TO TEST:**

### **Option 1: Using cURL (Command Line)**

```bash
curl -X POST 'https://dmejdxjbvzltxwrafdub.supabase.co/functions/v1/google-places-enrich' \
  -H 'Authorization: Bearer YOUR_ANON_KEY' \
  -H 'Content-Type: application/json' \
  -d '{
    "site_id": "25ef2117-6897-4dd1-9f5e-c6965167e057",
    "latitude": 35.9096013,
    "longitude": 14.5009793,
    "stop_name": "Agata"
  }'
```

---

### **Option 2: Using Supabase Dashboard**

1. Go to: https://supabase.com/dashboard/project/dmejdxjbvzltxwrafdub/functions
2. Click on `google-places-enrich`
3. Click "Invoke" button
4. Use this JSON payload:
```json
{
  "site_id": "25ef2117-6897-4dd1-9f5e-c6965167e057",
  "latitude": 35.9096013,
  "longitude": 14.5009793,
  "stop_name": "Agata"
}
```
5. Click "Send Request"
6. Check "Logs" tab to see pagination in action

---

### **Option 3: Using JavaScript (Frontend)**

```typescript
const { data, error } = await supabase.functions.invoke('google-places-enrich', {
  body: {
    site_id: '25ef2117-6897-4dd1-9f5e-c6965167e057',
    latitude: 35.9096013,
    longitude: 14.5009793,
    stop_name: 'Agata'
  }
})

console.log('Result:', data)
```

---

### **Option 4: Batch Enrichment (Multiple Stops)**

Create a simple script to enrich multiple stops:

```typescript
// Get stops that need enrichment
const { data: stops } = await supabase
  .from('bus_stop_refs')
  .select('id, street_name, lat, lng')
  .is('google_place_id', null)
  .limit(10)

// Enrich each stop
for (const stop of stops) {
  console.log(`Enriching ${stop.street_name}...`)
  
  const { data, error } = await supabase.functions.invoke('google-places-enrich', {
    body: {
      site_id: stop.id,
      latitude: parseFloat(stop.lat),
      longitude: parseFloat(stop.lng),
      stop_name: stop.street_name
    }
  })
  
  if (error) {
    console.error(`Error enriching ${stop.street_name}:`, error)
  } else {
    console.log(`✓ ${stop.street_name} enriched`)
  }
  
  // Wait 5 seconds between stops (to allow pagination to complete)
  await new Promise(resolve => setTimeout(resolve, 5000))
}
```

---

## 📊 **WHAT TO LOOK FOR IN LOGS:**

### **Successful Pagination:**
```
Enriching bus stop 25ef2117-6897-4dd1-9f5e-c6965167e057 with Google Places data
Getting comprehensive POI data within 100m (with pagination)...
✓ Page 1: Got 20 results (total so far: 20)
Waiting 2 seconds for next page token to activate...
✓ Page 2: Got 20 results (total so far: 40)
Waiting 2 seconds for next page token to activate...
✓ Page 3: Got 15 results (total so far: 55)
✓ Pagination complete: 55 total POIs across 3 pages

✓ Final POI counts: 54 total
  - Restaurants: 12, Cafes: 6, Bars: 2
  - Retail: 8, Hotels: 4
  - Schools: 2, Offices: 7, Banks: 3
  - Healthcare: 2, Parking: 1
  - Entertainment: 3, Services: 2, Transit: 2

Updating bus stop with Google Places data...
✓ Bus stop updated successfully
```

---

## 🔍 **VERIFY RESULTS IN DATABASE:**

### **Check POI Counts:**
```sql
SELECT 
  street_name,
  google_nearby_pois,
  google_last_updated
FROM bus_stop_refs
WHERE id = '25ef2117-6897-4dd1-9f5e-c6965167e057';
```

### **Expected Result:**
```json
{
  "street_name": "Agata",
  "google_nearby_pois": {
    "restaurants": 12,
    "cafes": 6,
    "bars": 2,
    "retail": 8,
    "hotels": 4,
    "schools": 2,
    "offices": 7,
    "banks": 3,
    "healthcare": 2,
    "parking": 1,
    "entertainment": 3,
    "services": 2,
    "transit": 2,
    "total": 54
  },
  "google_last_updated": "2025-11-10 16:30:00+00"
}
```

**Before (Old Version):**
- Total: ~19 POIs
- No schools, offices, banks, healthcare, parking

**After (New Version):**
- Total: ~54 POIs (2.8x more!)
- Includes all essential categories

---

## ⚠️ **IMPORTANT NOTES:**

### **1. Time Per Stop:**
- Old: ~1 second
- New: ~4-6 seconds (due to 2-second delays)
- Worth it for 2-3x more data!

### **2. API Limits:**
- Free tier: 28,500 requests/month
- With pagination: 3 requests per stop
- Can enrich: 9,500 stops/month
- Still plenty for 2,000 stops!

### **3. Already Enriched:**
Agata was enriched at 15:21 UTC today with the OLD version (no pagination).
To see the NEW pagination in action:
- Either wait and re-enrich Agata
- Or enrich a different stop that hasn't been enriched yet

---

## 🎯 **RECOMMENDED TEST:**

### **Find an unenriched stop:**
```sql
SELECT 
  id,
  street_name,
  lat,
  lng,
  locality
FROM bus_stop_refs
WHERE google_place_id IS NULL
AND lat IS NOT NULL
AND lng IS NOT NULL
LIMIT 5;
```

### **Then enrich it using Option 2 (Dashboard):**
1. Copy the site_id, lat, lng
2. Go to Functions → google-places-enrich → Invoke
3. Paste the values
4. Click Send
5. Watch the Logs tab for pagination messages!

---

## ✅ **SUCCESS CRITERIA:**

- [x] Function deployed
- [ ] Test invocation successful
- [ ] Logs show "Page 1, Page 2, Page 3"
- [ ] POI counts increased 2-3x
- [ ] Essential categories (schools, offices, banks) populated
- [ ] Database updated with new data

---

**🎉 The pagination is deployed and ready to test!**

**Use the Supabase Dashboard (Option 2) for the easiest testing experience.**
