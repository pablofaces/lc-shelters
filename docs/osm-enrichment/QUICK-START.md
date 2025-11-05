# 🚀 OSM Enrichment - Quick Start Guide

**Database:** dmejdxjbvzltxwrafdub  
**Time:** 15 minutes  
**Status:** Ready to deploy

---

## ⚡ Deploy in 3 Steps

### **1. Open Supabase SQL Editor**
- Go to: https://supabase.com/dashboard/project/dmejdxjbvzltxwrafdub
- Click: **SQL Editor** → **New Query**

### **2. Run Migration**
- Open: `docs/osm-enrichment/DEPLOY-DATABASE.sql`
- Copy all (Ctrl+A, Ctrl+C)
- Paste into SQL Editor
- Click **Run** (Ctrl+Enter)

### **3. Validate**
- Open: `docs/osm-enrichment/VALIDATE-DEPLOYMENT.sql`
- Run queries one by one
- Verify all return expected results

---

## ✅ Success Check

Run this query:
```sql
SELECT 
  (SELECT COUNT(*) FROM osm_enrichment_data) as osm_data,
  (SELECT COUNT(*) FROM site_location_intelligence) as intelligence,
  (SELECT COUNT(*) FROM api_integrations) as integrations,
  (SELECT COUNT(*) FROM bus_stop_refs) as bus_stops,
  (SELECT COUNT(*) FROM site_intelligence_summary) as view_count;
```

**Expected:**
- osm_data: 0
- intelligence: 0
- integrations: 2
- bus_stops: 26
- view_count: 26

---

## 📊 What You Get

**5 Tables:**
- `osm_enrichment_data` - Raw OSM queries
- `site_location_intelligence` - Processed scores
- `site_audience_profiles` - Audience segments
- `osm_job_queue` - Job processing
- `api_integrations` - API configs

**2 Views:**
- `site_intelligence_summary` - Dashboard data
- `programmatic_inventory` - DSP/SSP API

**2 Integrations:**
- OpenStreetMap (Overpass API)
- TomTom (Traffic data)

---

## 🎯 Next Steps

After deployment:

**Day 3-4: TypeScript Setup**
```bash
npx supabase gen types typescript --project-id dmejdxjbvzltxwrafdub > src/types/supabase.ts
```

**Day 5-7: OSM Client**
- Create enrichment client
- Test with 1 site

**Day 8-10: Batch Processing**
- Queue all 26 sites
- Process enrichment jobs

---

## 📁 Files Reference

| File | Purpose |
|------|---------|
| `DEPLOY-DATABASE.sql` | Complete migration script |
| `VALIDATE-DEPLOYMENT.sql` | Validation queries |
| `DEPLOYMENT-INSTRUCTIONS.md` | Detailed guide |
| `00-IMPLEMENTATION-PLAN.md` | 8-week roadmap |

---

## 🆘 Quick Troubleshooting

**Error: "relation bus_stop_refs does not exist"**
→ Check: `SELECT COUNT(*) FROM bus_stop_refs;` should return 26

**Error: "table already exists"**
→ Tables already deployed, skip to validation

**Views return 0 rows**
→ Check: `SELECT COUNT(*) FROM bus_stop_refs;` must be 26

---

**Ready?** Open Supabase and run `DEPLOY-DATABASE.sql`! 🚀
