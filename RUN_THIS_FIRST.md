# ⚠️ IMPORTANT: Run Database Migration First!

## 🔴 **The NSO data table doesn't exist yet!**

Before you can upload the CSV, you need to create the database table.

---

## 🚀 **Quick Fix (2 steps):**

### **Step 1: Open Supabase Dashboard**
1. Go to: https://supabase.com/dashboard/project/dmejdxjbvzltxwrafdub
2. Click on **SQL Editor** in the left sidebar

### **Step 2: Run the Migration**
1. Click **"New Query"**
2. Copy and paste the entire contents of: `database/create_nso_locality_data.sql`
3. Click **"Run"** (or press Ctrl+Enter)
4. You should see: "Success. No rows returned"

---

## ✅ **Then Upload the CSV:**

After the table is created:

1. Go to: `http://localhost:8081/app/admin/settings`
2. Scroll to **Data Management** section
3. Click **NSO Statistics** tab
4. Click **Upload CSV**
5. Select `nso_census_2021_ACTUAL.csv`
6. Import!

---

## 📋 **SQL to Run:**

The file is here: `database/create_nso_locality_data.sql`

Or copy this:

```sql
CREATE TABLE IF NOT EXISTS nso_locality_data (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  locality VARCHAR(100) NOT NULL UNIQUE,
  
  -- Demographics
  population INTEGER,
  population_density DECIMAL,
  median_age DECIMAL,
  households INTEGER,
  median_income DECIMAL,
  employment_rate DECIMAL,
  
  -- Economic
  business_count INTEGER,
  retail_establishments INTEGER,
  commercial_establishments INTEGER,
  
  -- Tourism
  annual_tourists INTEGER,
  hotel_capacity INTEGER,
  tourism_intensity_score INTEGER,
  
  -- Transport
  daily_commuters INTEGER,
  public_transport_usage DECIMAL,
  
  -- Metadata
  data_year INTEGER,
  notes TEXT,
  last_updated TIMESTAMP DEFAULT NOW(),
  
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_nso_locality ON nso_locality_data(locality);
CREATE INDEX IF NOT EXISTS idx_nso_data_year ON nso_locality_data(data_year);

ALTER TABLE nso_locality_data ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow read access to all authenticated users"
  ON nso_locality_data FOR SELECT TO authenticated USING (true);

CREATE POLICY "Allow admin full access"
  ON nso_locality_data FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM tenant_members tm
      JOIN tenants t ON t.id = tm.tenant_id
      WHERE tm.user_id = auth.uid()
        AND t.type = 'Faces'
        AND tm.role IN ('Admin', 'Owner')
    )
  );
```

---

## 🎯 **Summary:**

1. ✅ **Create table** (run SQL in Supabase dashboard)
2. ✅ **Upload CSV** (via Settings → NSO Statistics)
3. ✅ **Verify** (68 localities imported)

---

**The SQL file is ready in `database/create_nso_locality_data.sql`!**

**Run it in Supabase SQL Editor first, then upload the CSV!** 🚀
