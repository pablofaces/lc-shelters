# 🔧 Fix Nightly Enrichment Authentication

## 🚨 **ISSUE IDENTIFIED:**
The nightly enrichment cron job is failing with **401 Unauthorized** because the Edge Function is missing required environment variables.

---

## 📊 **CURRENT STATUS:**

### ✅ What's Working:
- Cron job created and scheduled (2 AM UTC daily)
- Edge Function deployed successfully
- 1,666 stops need enrichment

### ❌ What's Broken:
- Edge Function returns 401 Unauthorized
- Missing environment variables
- No enrichments happening

---

## 🔧 **FIX STEPS:**

### **Step 1: Get Your Service Role Key**

1. Go to: https://supabase.com/dashboard/project/dmejdxjbvzltxwrafdub/settings/api
2. Scroll to **"Project API keys"**
3. Copy the **`service_role`** key (starts with `eyJhbGci...`)
4. ⚠️ **Keep this secret!** Don't commit it to git

### **Step 2: Set Environment Variables**

1. Go to: https://supabase.com/dashboard/project/dmejdxjbvzltxwrafdub/functions
2. Click on **"nightly-enrichment"** function
3. Click **"Settings"** tab
4. Under **"Environment Variables"**, add these 3 variables:

| Variable Name | Value |
|---------------|-------|
| `GOOGLE_MAPS_API_KEY` | Your Google Maps API key |
| `SUPABASE_URL` | `https://dmejdxjbvzltxwrafdub.supabase.co` |
| `SUPABASE_SERVICE_ROLE_KEY` | The service_role key from Step 1 |

5. Click **"Save"**

### **Step 3: Recreate the Cron Job**

Run this SQL in Supabase Dashboard → SQL Editor:

```sql
-- Recreate cron job with proper authentication
SELECT cron.schedule(
  'nightly-enrichment',
  '0 2 * * *',  -- 2 AM UTC daily
  $$
  SELECT
    net.http_post(
      url:='https://dmejdxjbvzltxwrafdub.supabase.co/functions/v1/nightly-enrichment',
      headers:=jsonb_build_object(
        'Content-Type','application/json',
        'Authorization', 'Bearer ' || current_setting('app.settings.service_role_key')
      ),
      body:='{}'::jsonb
    ) as request_id;
  $$
);
```

### **Step 4: Test Manually**

After setting environment variables, test the function:

```powershell
# Replace YOUR_SERVICE_ROLE_KEY with the actual key
Invoke-WebRequest `
  -Uri "https://dmejdxjbvzltxwrafdub.supabase.co/functions/v1/nightly-enrichment" `
  -Method POST `
  -Headers @{
    "Authorization"="Bearer YOUR_SERVICE_ROLE_KEY"
    "Content-Type"="application/json"
  } `
  -Body "{}"
```

**Expected Response:**
```json
{
  "success": true,
  "message": "Processed 50 stops",
  "results": {
    "total": 50,
    "googleSuccess": 48,
    "googleFailed": 2,
    "osmSuccess": 50,
    "osmFailed": 0
  }
}
```

---

## 📊 **VERIFY IT'S WORKING:**

### Check Recent Enrichments:
```sql
SELECT 
  COUNT(*) as enriched_last_hour
FROM bus_stop_refs
WHERE google_last_updated > NOW() - INTERVAL '1 hour';
```

Should return **50** after first run.

### Check Cron Job History:
```sql
SELECT 
  runid,
  status,
  return_message,
  start_time,
  end_time
FROM cron.job_run_details
ORDER BY start_time DESC
LIMIT 5;
```

Should show **"succeeded"** status.

---

## 🎯 **EXPECTED TIMELINE:**

After fixing:
- **Tonight (2 AM UTC):** First 50 stops enriched
- **Tomorrow night:** Next 50 stops
- **Day 34:** All 1,666 stops enriched (1,666 ÷ 50 = ~34 nights)
- **After that:** 30-day refresh cycle maintains fresh data

---

## 💰 **COST:**

- **Google Places API:** ~$48/month (50 stops/night)
- **Supabase:** $0 (within free tier)

---

## ✅ **CHECKLIST:**

- [ ] Get service role key from Supabase Dashboard
- [ ] Set 3 environment variables in Edge Function settings
- [ ] Recreate cron job with SQL above
- [ ] Test manually with PowerShell command
- [ ] Verify enrichments are happening (SQL query)
- [ ] Check cron job history shows success

---

**Once environment variables are set, the system will run automatically every night at 2 AM UTC!** 🚀
