# 🚀 OSM Setup - Copy/Paste Commands

**Status:** Database ready, now importing data  
**Time:** 30 minutes remaining

---

## 📥 **STEP 1: DOWNLOAD MALTA OSM DATA** (5 minutes)

### Option A: Using wget (Git Bash / WSL)
```bash
cd c:\pure-beginning-place
wget https://download.geofabrik.de/europe/malta-latest.osm.pbf
```

### Option B: Using PowerShell
```powershell
cd c:\pure-beginning-place
Invoke-WebRequest -Uri "https://download.geofabrik.de/europe/malta-latest.osm.pbf" -OutFile "malta-latest.osm.pbf"
```

### Option C: Manual Download
1. Go to: https://download.geofabrik.de/europe/malta.html
2. Click "malta-latest.osm.pbf" (about 50MB)
3. Save to: `c:\pure-beginning-place\malta-latest.osm.pbf`

**✅ Verify:** File should be ~50MB

---

## 🔧 **STEP 2: INSTALL TOOLS** (5 minutes)

### Install osmtogeojson (Node.js tool)
```bash
npm install -g osmtogeojson
```

### Install osmium-tool

**Windows:**
1. Download from: https://github.com/osmcode/osmium-tool/releases
2. Get latest `osmium-tool-*-win64.zip`
3. Extract to `C:\osmium\`
4. Add `C:\osmium\` to PATH

**Or use Chocolatey:**
```powershell
choco install osmium-tool
```

**macOS:**
```bash
brew install osmium-tool
```

**Linux:**
```bash
sudo apt-get install osmium-tool
```

**✅ Verify:**
```bash
osmium --version
osmtogeojson --version
```

---

## 🗺️ **STEP 3: EXTRACT & CONVERT** (10 minutes)

### Extract Roads
```bash
cd c:\pure-beginning-place

# Filter for roads only
osmium tags-filter malta-latest.osm.pbf w/highway -o malta-roads.osm.pbf

# Convert to GeoJSON
osmtogeojson malta-roads.osm.pbf > malta-roads.geojson
```

### Extract POIs
```bash
# Filter for POIs
osmium tags-filter malta-latest.osm.pbf n/amenity n/shop n/tourism n/leisure -o malta-pois.osm.pbf

# Convert to GeoJSON
osmtogeojson malta-pois.osm.pbf > malta-pois.geojson
```

**✅ Verify:**
```bash
# Check file sizes
ls -lh malta-roads.geojson malta-pois.geojson

# Should see:
# malta-roads.geojson: ~20-30MB
# malta-pois.geojson: ~5-10MB
```

---

## 📤 **STEP 4: IMPORT TO SUPABASE** (15 minutes)

### Get Service Role Key

1. Go to: https://supabase.com/dashboard/project/dmejdxjbvzltxwrafdub/settings/api
2. Copy the **service_role** key (not anon key!)
3. Keep it secret!

### Set Environment Variable

**PowerShell:**
```powershell
$env:SUPABASE_SERVICE_ROLE_KEY="your_service_role_key_here"
```

**Git Bash / WSL:**
```bash
export SUPABASE_SERVICE_ROLE_KEY="your_service_role_key_here"
```

### Run Import Script
```bash
cd c:\pure-beginning-place
npx tsx import-osm-data.ts malta-roads.geojson malta-pois.geojson
```

**Expected output:**
```
🚀 OSM Data Import
════════════════════════════════════════════════════════════

Files to import:
  Roads: malta-roads.geojson
  POIs: malta-pois.geojson

🚗 Importing roads from: malta-roads.geojson
   Found 15000 road features
   Progress: 15000 roads imported...
   ✅ Total roads imported: 15000

📍 Importing POIs from: malta-pois.geojson
   Found 8000 POI features
   Progress: 8000 POIs imported...
   ✅ Total POIs imported: 8000

📊 Getting OSM statistics...
   Statistics:
   ├─ Roads: 15000
   │  Top types:
   │  ├─ residential: 8500
   │  ├─ service: 3200
   │  ├─ tertiary: 1800
   │  ├─ secondary: 900
   │  ├─ primary: 600
   └─ POIs: 8000
      Top amenities:
      ├─ restaurant: 1200
      ├─ cafe: 800
      ├─ bank: 400
      ├─ pharmacy: 300
      ├─ school: 250

✅ Import complete!
```

**⏱️ Time:** About 10-15 minutes

---

## 🎯 **STEP 5: ENRICH ALL BUS STOPS** (5 minutes)

**I'll run this via MCP when you're ready!**

Just say: "enrich all stops now"

The command will:
- Query all 1,850 bus stops
- Find nearest road for each
- Count POIs at 50m, 100m, 250m, 500m
- Save to `osm_enrichment_data` table
- Takes about 5 minutes

---

## ✅ **VERIFICATION**

After enrichment, check results:

```sql
-- How many stops enriched?
SELECT COUNT(*) FROM osm_enrichment_data;
-- Should be: 1850

-- Sample data
SELECT 
  site_id,
  road_name,
  road_type,
  lanes,
  has_sidewalk,
  has_lighting,
  poi_counts_50m,
  completeness_score
FROM osm_enrichment_data
LIMIT 5;

-- Coverage stats
SELECT 
  CASE 
    WHEN road_type IS NOT NULL THEN 'Has road data'
    ELSE 'Missing road data'
  END as status,
  COUNT(*) as count,
  ROUND(COUNT(*)::numeric / SUM(COUNT(*)) OVER () * 100, 1) as percentage
FROM osm_enrichment_data
GROUP BY status;
```

---

## 🎉 **SUCCESS CRITERIA**

After completion:
- ✅ ~15,000 roads imported
- ✅ ~8,000 POIs imported
- ✅ 1,850 bus stops enriched
- ✅ Confidence scores increased to 75%
- ✅ All data queryable locally

---

## ⚠️ **TROUBLESHOOTING**

### "osmium: command not found"
- Make sure osmium-tool is installed
- Check PATH includes osmium directory
- Try full path: `C:\osmium\osmium.exe`

### "osmtogeojson: command not found"
- Run: `npm install -g osmtogeojson`
- Restart terminal

### "SUPABASE_SERVICE_ROLE_KEY is required"
- Get key from Supabase dashboard
- Set environment variable
- Make sure it's the service_role key (starts with `eyJ...`)

### Import script errors
- Check GeoJSON files exist
- Check file sizes are reasonable
- Try smaller batch size in script

### Out of memory
- Close other applications
- Process files in smaller chunks
- Increase Node.js memory: `NODE_OPTIONS=--max-old-space-size=4096 npx tsx import-osm-data.ts`

---

## 📞 **NEED HELP?**

Just ask! I can:
- Debug any errors
- Modify the import script
- Run queries via MCP
- Check progress

---

**Ready? Start with Step 1!** 🚀
