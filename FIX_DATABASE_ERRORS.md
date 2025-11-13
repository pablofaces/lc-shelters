# 🔧 Fix Database Errors - Quick Guide

## 🚨 Current Issues Found

Your application has **4 missing database tables** causing 404 and 406 errors:

1. ❌ `stop_infrastructure` (404 - Table doesn't exist)
2. ❌ `commercial_viability` (406 - Schema/RLS issue)
3. ❌ `traffic_impression_data` (406 - Schema/RLS issue)
4. ❌ `commercial_context_scores` (406 - Schema/RLS issue)
5. ❌ `calculate_infrastructure_score` RPC function (404 - Function doesn't exist)

## ✅ Solution Ready

I've created a complete SQL migration file that will fix all these issues.

---

## 📋 How to Apply the Fix

### **Option 1: Supabase Dashboard (Recommended)**

1. **Open Supabase Dashboard**
   - Go to: https://supabase.com/dashboard
   - Select your project: `dmejdxjbvzltxwrafdub`

2. **Open SQL Editor**
   - Click "SQL Editor" in the left sidebar
   - Click "New Query"

3. **Copy & Paste the Migration**
   - Open: `APPLY_MISSING_MIGRATIONS.sql` (in your project root)
   - Copy ALL contents (Ctrl+A, Ctrl+C)
   - Paste into SQL Editor

4. **Run the Migration**
   - Click "Run" button (or press Ctrl+Enter)
   - Wait for completion (~5-10 seconds)

5. **Verify Success**
   - You should see a success message
   - Check the verification queries at the bottom

### **Option 2: Command Line**

```bash
# Using psql (if you have connection string)
psql "your-supabase-connection-string" < APPLY_MISSING_MIGRATIONS.sql

# Or using Supabase CLI
npx supabase db push
```

---

## 🎯 What This Migration Does

### 1. Creates `stop_infrastructure` Table
- Stores physical infrastructure data for bus stops
- Road type, pavement width, lighting, surface quality
- Planning zones, utility conflicts
- Auto-calculates infrastructure scores (0-100)

### 2. Creates `commercial_viability` Table
- Revenue potential estimates
- Commercial density scores
- Retail/office proximity
- Tourism scores

### 3. Creates `traffic_impression_data` Table
- Daily vehicle counts
- Peak hour traffic
- Impression estimates (daily/weekly/monthly)
- TomTom data integration

### 4. Creates `commercial_context_scores` Table
- Walkability, commercial intensity, tourism, visibility scores
- POI counts (restaurants, retail, hotels, offices within 500m)
- Overall commercial score

### 5. Creates `calculate_infrastructure_score` Function
- RPC function to calculate infrastructure scores
- Weighted scoring algorithm
- Auto-triggered on insert/update

### 6. Security & Performance
- ✅ Row Level Security (RLS) policies
- ✅ Indexes for fast queries
- ✅ Proper permissions (Faces-only write access)
- ✅ Foreign key constraints

---

## 🔄 After Running the Migration

1. **Refresh your browser** (Ctrl+R or F5)
2. **Check the Bus Stop Detail page** - Errors should be gone
3. **Verify in Chrome DevTools**:
   - Press F12
   - Go to Console tab
   - Should see no more 404/406 errors

---

## 📊 Expected Results

### Before:
```
❌ 404 - stop_infrastructure not found
❌ 404 - calculate_infrastructure_score not found
❌ 406 - commercial_viability schema error
❌ 406 - traffic_impression_data schema error
❌ 406 - commercial_context_scores schema error
```

### After:
```
✅ 200 - stop_infrastructure (empty, ready for data)
✅ 200 - commercial_viability (empty, ready for data)
✅ 200 - traffic_impression_data (empty, ready for data)
✅ 200 - commercial_context_scores (empty, ready for data)
✅ calculate_infrastructure_score function available
```

---

## 🐛 Troubleshooting

### "Permission denied"
- Make sure you're logged in as a Supabase admin
- Check your database connection

### "Table already exists"
- The migration uses `CREATE TABLE IF NOT EXISTS`
- Safe to run multiple times
- Will skip existing tables

### "Function already exists"
- The migration uses `CREATE OR REPLACE FUNCTION`
- Will update the function if it exists

### Still seeing errors?
- Clear browser cache (Ctrl+Shift+Delete)
- Hard refresh (Ctrl+Shift+R)
- Check Supabase logs for detailed errors

---

## 📈 Next Steps (Optional)

After fixing the errors, you can:

1. **Populate Infrastructure Data**
   - Import survey data
   - Calculate scores for existing bus stops

2. **Populate Commercial Data**
   - Run commercial viability analysis
   - Import POI data from OSM

3. **Import Traffic Data**
   - Connect TomTom API
   - Import historical traffic data

4. **Test the Features**
   - View bus stop detail pages
   - Check infrastructure scores
   - Verify commercial viability data

---

## ✅ Completion Checklist

- [ ] Open Supabase Dashboard
- [ ] Navigate to SQL Editor
- [ ] Copy contents of `APPLY_MISSING_MIGRATIONS.sql`
- [ ] Paste into SQL Editor
- [ ] Click "Run"
- [ ] Wait for success message
- [ ] Refresh your application
- [ ] Verify no more 404/406 errors in console
- [ ] Test bus stop detail page

---

## 📞 Need Help?

If you encounter any issues:
1. Check the Supabase logs for detailed error messages
2. Verify your database connection
3. Make sure you have admin permissions
4. Try running the migration in smaller chunks

---

**Status:** 🟡 Migration Ready - Waiting for Execution
**File:** `APPLY_MISSING_MIGRATIONS.sql`
**Estimated Time:** 5-10 seconds
