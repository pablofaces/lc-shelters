# 🚀 Quick Start Guide: Getting Data to Display

**Problem:** Bus stop shows blank cards (Commercial Context, Traffic Analysis, Infrastructure, etc.)

**Solution:** You need to enrich the bus stop data first!

---

## 📋 STEP-BY-STEP INSTRUCTIONS

### Step 1: Run Database Migration

First, make sure the new tables are created:

```bash
cd c:\pure-beginning-place
supabase db push
```

This will create:
- `tourism_seasonal_data` (with 2024 Malta data)
- `malta_locality_config` (with 11 localities)
- `poi_traffic_config` (with 15 POI types)
- `traffic_estimates_history`

### Step 2: Navigate to a Bus Stop

1. Open your app: `http://localhost:5173` (or your dev URL)
2. Go to **Bus Stops** page
3. Click on any bus stop (e.g., "Agata" in Sliema)

### Step 3: Click "Enrich Location" Button

**Location:** Top right of the page, next to the back button

**What it does:**
1. Calls OSM (OpenStreetMap) API to get:
   - Road characteristics (speed, lanes, width)
   - Nearby POIs (shops, restaurants, schools, etc.)
   - Building data
   - Natural features
2. Calls Google Places API to get:
   - Bus stop photos
   - Ratings
   - Additional place data
3. Calculates location intelligence scores:
   - Walkability score
   - Commercial intensity
   - Tourism score
   - Visibility score
   - Transit connectivity

**Expected time:** 5-10 seconds

**Result:** Page will reload with enriched data

### Step 4: Verify Data Populated

After enrichment, you should see:

✅ **Site Information Card**
- Photo from Google Places
- Coordinates
- TM Number
- Routes

✅ **Location Intelligence Card**
- Walkability Score
- Commercial Intensity
- Tourism Score
- Visibility Score
- Transit Connectivity
- Premium Tier

✅ **Commercial Context Card**
- Total POIs
- Commercial Score
- Competition Level
- Footfall Potential
- POI Categories

✅ **Infrastructure Scoring Card**
- Overall Score
- Breakdown by category

✅ **Commercial Viability Card**
- Overall Score
- CPM Rate
- Monthly Revenue
- Annual Revenue
- Traffic Analysis

### Step 5: Estimate Traffic

Now that OSM data is available, you can estimate traffic:

1. Scroll to **"Traffic Analysis"** card (new card after Commercial Viability)
2. Click **"Estimate Traffic"** button
3. Wait 2-3 seconds for calculation
4. View results:
   - Vehicular Traffic
   - Pedestrian Footfall
   - Bus Passengers
   - Estimation Breakdown Chart
   - Validation Results
   - Confidence Score
5. Click **"Save Estimate to Database"** to persist

---

## 🔍 TROUBLESHOOTING

### Issue 1: "Enrich Location" button doesn't appear

**Cause:** Not logged in or wrong role

**Solution:**
1. Make sure you're logged in
2. Check user role (currently shows for all authenticated users)
3. Check browser console for errors

### Issue 2: Enrichment fails with error

**Possible causes:**
1. **OSM API timeout** - Try again in a few seconds
2. **Invalid coordinates** - Check bus stop has valid lat/lng
3. **Network error** - Check internet connection
4. **Edge Function not deployed** - Check Supabase dashboard

**Debug steps:**
```bash
# Check Edge Functions are deployed
supabase functions list

# Check logs
supabase functions logs osm-enrich-site
supabase functions logs google-places-enrich
```

### Issue 3: "Estimate Traffic" button doesn't work

**Cause:** Missing OSM data

**Solution:**
1. Click "Refresh Data" button first
2. Wait for enrichment to complete
3. Then try "Estimate Traffic" again

**Why:** The traffic estimation needs:
- Road speed (from OSM)
- Number of lanes (from OSM)
- Road type (from OSM)
- Nearby POIs (from OSM)

### Issue 4: Charts not displaying

**Cause:** Missing Recharts library or data format issue

**Solution:**
```bash
# Install Recharts (should already be installed)
npm install recharts

# Restart dev server
npm run dev
```

### Issue 5: Low confidence score

**Causes:**
- Missing speed data → Run "Refresh Data"
- Missing passenger data → Import CSV from Transport Malta
- Missing tourism data → Check database migration ran
- Missing locality config → Check database migration ran

**Check data:**
```sql
-- Check if tourism data exists
SELECT * FROM tourism_seasonal_data WHERE year = 2024;

-- Check if locality config exists
SELECT * FROM malta_locality_config WHERE locality_name = 'Sliema';

-- Check if POI config exists
SELECT * FROM poi_traffic_config LIMIT 5;

-- Check if OSM data exists for bus stop
SELECT osm_enrichment_data FROM site_location_intelligence 
WHERE site_id = 'your-bus-stop-id';
```

---

## 🎯 EXPECTED WORKFLOW

### For a New Bus Stop:

```
1. Navigate to bus stop
   ↓
2. Click "Enrich Location" (wait 5-10 sec)
   ↓
3. Page reloads with data populated
   ↓
4. Scroll to "Traffic Analysis" card
   ↓
5. Click "Estimate Traffic" (wait 2-3 sec)
   ↓
6. View results and charts
   ↓
7. Click "Save Estimate to Database"
   ↓
8. Done! All data now available
```

### For an Already-Enriched Bus Stop:

```
1. Navigate to bus stop
   ↓
2. All cards show data (already enriched)
   ↓
3. Scroll to "Traffic Analysis" card
   ↓
4. Click "Estimate Traffic" (if not already estimated)
   ↓
5. View/update results
```

---

## 📊 DATA DEPENDENCIES

```
Bus Stop (base data)
  ↓
OSM Enrichment (click "Enrich Location")
  ├─ Road characteristics → Traffic Estimation
  ├─ POI data → Commercial Context
  ├─ Building data → Infrastructure Scoring
  └─ Location intelligence → Commercial Viability
  ↓
Traffic Estimation (click "Estimate Traffic")
  ├─ Uses OSM road data
  ├─ Uses tourism data (from DB)
  ├─ Uses locality config (from DB)
  └─ Uses POI config (from DB)
  ↓
Commercial Viability Calculation
  ├─ Uses traffic estimates
  ├─ Uses passenger data
  ├─ Uses infrastructure scores
  └─ Uses commercial context
```

---

## ✅ CHECKLIST FOR FULL DATA

Before expecting all features to work:

- [ ] Database migration ran (`supabase db push`)
- [ ] Tourism data seeded (check `tourism_seasonal_data` table)
- [ ] Locality config seeded (check `malta_locality_config` table)
- [ ] POI config seeded (check `poi_traffic_config` table)
- [ ] Bus stop has valid coordinates (lat/lng)
- [ ] Clicked "Enrich Location" button
- [ ] Enrichment completed successfully
- [ ] Page reloaded with new data
- [ ] OSM data visible in Location Intelligence card
- [ ] Commercial Context card shows POIs
- [ ] Infrastructure Scoring card shows scores
- [ ] Clicked "Estimate Traffic" button
- [ ] Traffic estimate completed successfully
- [ ] Charts are visible
- [ ] Clicked "Save Estimate to Database"

---

## 🚀 QUICK TEST

**To test everything works:**

1. **Pick a bus stop with good data:**
   - Agata (Sliema) - Good example
   - Valletta Main Gate - High traffic
   - Any urban bus stop

2. **Run enrichment:**
   ```
   Click "Enrich Location" → Wait → Page reloads
   ```

3. **Verify cards populated:**
   - Location Intelligence ✓
   - Commercial Context ✓
   - Infrastructure Scoring ✓
   - Commercial Viability ✓

4. **Estimate traffic:**
   ```
   Click "Estimate Traffic" → Wait → View results
   ```

5. **Check results:**
   - Vehicular traffic number ✓
   - Pedestrian footfall number ✓
   - Breakdown chart ✓
   - Confidence badge ✓

**If all steps work → System is functioning correctly!**

---

## 💡 PRO TIPS

1. **Enrich multiple stops at once:**
   - Use the OSM enrichment CLI scripts
   - `npm run osm:queue-all` - Queue all stops
   - `npm run osm:process` - Process queue

2. **Import passenger data:**
   - Go to Data Import page
   - Upload Transport Malta CSV
   - This populates `daily_passengers` field

3. **Check data freshness:**
   - Location Intelligence card shows "Last updated"
   - Re-enrich if data is stale (>30 days)

4. **Use validation warnings:**
   - They help identify data quality issues
   - Review suggestions and verify manually
   - Not all warnings are errors!

5. **Save estimates regularly:**
   - Historical tracking requires saved estimates
   - Trend charts need 2+ data points
   - Save after each estimation

---

## 📞 NEED HELP?

**Check logs:**
```bash
# Browser console
F12 → Console tab

# Supabase Edge Function logs
supabase functions logs osm-enrich-site --tail

# Database queries
supabase db logs --tail
```

**Common error messages:**

| Error | Cause | Solution |
|-------|-------|----------|
| "No OSM data" | Enrichment not run | Click "Enrich Location" |
| "Missing speed data" | OSM didn't return speed | Manual entry or re-enrich |
| "Low confidence" | Incomplete data | Check all data sources |
| "Validation failed" | Data inconsistency | Review warnings |

---

**This guide should help you get all the data displaying correctly!** 🎉
