# 🔧 Database Setup Required

**Status:** ⚠️ Database needs seed data  
**Issue:** `bus_stop_refs` table is empty (0 rows)  
**Expected:** 26 bus stops

---

## 🎯 Quick Fix

The database needs the seed migration to be applied. This will create:
- ✅ 5 sample tenants (Valletta, Sliema, Mosta, Birkirkara, Faces NGO)
- ✅ 26 bus stops across Malta
- ✅ Test data for OSM enrichment

---

## 📋 Option 1: Run Migration via Supabase CLI (Recommended)

```bash
# Push all pending migrations to database
npx supabase db push
```

This will apply the seed migration: `20251023150000_seed_bus_stops.sql`

---

## 📋 Option 2: Manual SQL Execution

1. **Open Supabase SQL Editor:**
   - Go to: https://supabase.com/dashboard/project/dmejdxjbvzltxwrafdub
   - Click: **SQL Editor** → **New Query**

2. **Copy the seed migration:**
   - Open: `supabase/migrations/20251023150000_seed_bus_stops.sql`
   - Copy all contents (Ctrl+A, Ctrl+C)

3. **Execute:**
   - Paste into SQL Editor
   - Click **Run** (Ctrl+Enter)

4. **Verify:**
   ```sql
   SELECT COUNT(*) FROM bus_stop_refs;
   -- Should return: 26
   
   SELECT COUNT(*) FROM tenants WHERE type IN ('LocalCouncil', 'Faces');
   -- Should return: 5
   ```

---

## 📋 Option 3: Use Supabase Dashboard

1. Go to **Database** → **Migrations**
2. Check if `20251023150000_seed_bus_stops` is listed
3. If not applied, click **Apply** or **Run**

---

## ✅ After Setup

Once the seed data is loaded, run the test again:

```bash
npm run osm:test-simple
```

**Expected output:**
```
🚀 OSM Enrichment Test

📍 Fetching bus stop...
   Found 26 bus stops in database
✅ Tower Road, Sliema
   (35.9125, 14.5019)

🌍 Enriching with OSM...
✅ OSM data retrieved
   POIs 100m: 15 types
   POIs 250m: 28 types

📊 Calculating scores...
✅ Scores:
   Walkability: 75/100
   Commercial: 82/100
   Tourism: 45/100
   Transit: 90/100
   Visibility: 68/100
   Overall: 72/100

🏷️  Classifying...
✅ Classification:
   Zone: urban_commercial
   Audience: commuters
   Tier: 7/10
   Confidence: 85.0%

💰 CPM Recommendation:
   Base: €3.50
   Multiplier: 2.32x
   Recommended: €8.12

🎉 SUCCESS!
```

---

## 📊 What Gets Seeded

### **Tenants (5):**
- Valletta Local Council
- Sliema Local Council
- Mosta Local Council
- Birkirkara Local Council
- Faces NGO

### **Bus Stops (26):**
- **Valletta:** 5 stops (Republic Street, Kingsway, etc.)
- **Sliema:** 5 stops (Tower Road, The Strand, etc.)
- **Mosta:** 5 stops (Constitution Street, Republic Street, etc.)
- **Birkirkara:** 5 stops (Main Street, High Street, etc.)
- **St. Julian's:** 6 stops (Spinola Bay, Paceville, etc.)

All with real GPS coordinates in Malta! 🇲🇹

---

## 🔍 Troubleshooting

**Error: "relation bus_stop_refs does not exist"**
- The table schema migration hasn't been applied
- Run all migrations: `npx supabase db push`

**Error: "duplicate key value violates unique constraint"**
- Seed data already exists
- Safe to ignore, or run: `SELECT COUNT(*) FROM bus_stop_refs;` to verify

**Error: "permission denied"**
- Check Supabase connection
- Verify you're connected to the correct project

---

## 🚀 Next Steps

1. **Apply seed migration** (choose one option above)
2. **Verify data:** `SELECT COUNT(*) FROM bus_stop_refs;`
3. **Run test:** `npm run osm:test-simple`
4. **Enrich all sites:** `npm run osm:start`

---

**Ready to proceed?** Choose an option above and apply the seed data! 🎯
