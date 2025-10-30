# 🚀 Deploy Edge Functions - Quick Guide

## ✅ **What Was Fixed**

Both edge functions now have proper CORS headers with explicit HTTP 200 status for OPTIONS preflight requests.

### **Files Updated:**
1. ✅ `supabase/functions/detect-gis-layers/index.ts`
2. ✅ `supabase/functions/extract-gis-data/index.ts`

### **Changes Made:**
- Added CORS headers to all responses
- Added explicit `status: 200` to OPTIONS handler
- Fixed storage bucket name from `project-files` to `project-documents`

---

## 🚀 **Deploy Both Functions**

### **Option 1: Supabase Dashboard (Recommended)**

#### **Deploy detect-gis-layers:**
1. Go to: https://supabase.com/dashboard/project/dmejdxjbvzltxwrafdub/functions
2. Click `detect-gis-layers`
3. Click "Deploy new version"
4. Copy entire file: `supabase/functions/detect-gis-layers/index.ts`
5. Paste and click "Deploy"

#### **Deploy extract-gis-data:**
1. Click `extract-gis-data`
2. Click "Deploy new version"
3. Copy entire file: `supabase/functions/extract-gis-data/index.ts`
4. Paste and click "Deploy"

---

### **Option 2: CLI**

```bash
# Deploy both functions
npx supabase functions deploy detect-gis-layers
npx supabase functions deploy extract-gis-data

# Or deploy all functions at once
npx supabase functions deploy
```

---

## 🧪 **Test After Deployment**

### **Step 1: Refresh Survey Page**
- URL: http://localhost:8080/survey/NNMxtyz3PCq0nEW0jYOuW6zx1REXbGR7gmhSNtmgT6E=
- Hard refresh: `Ctrl+Shift+R` (Windows) or `Cmd+Shift+R` (Mac)

### **Step 2: Upload DXF File**
- Select: `test-data/sample-bus-shelter-survey.dxf`
- Click "Upload & Extract Data"

### **Step 3: Verify Layer Detection**
**Expected:**
- ✅ No CORS errors in console
- ✅ Layer Mapping Dialog appears
- ✅ Shows detected layers: `PAVEMENT`, `ROAD`, `KERB`, `TREE`, `UTILITY`

### **Step 4: Confirm Mapping**
- Click "Confirm Mapping & Extract Data"

### **Step 5: Verify Data Extraction**
**Expected:**
- ✅ No CORS errors
- ✅ Success message: "GIS data extracted successfully"
- ✅ Form auto-populated with:
  - Pavement width: 2.8m
  - Road width: 6.5m
  - Kerb height: 125mm
  - Trees: 2 detected

---

## ❌ **If Still Getting CORS Errors**

### **Check 1: Function Deployed?**
- Go to Supabase Dashboard → Functions
- Check "Last deployed" timestamp
- Should be recent (within last few minutes)

### **Check 2: Browser Cache**
- Clear browser cache
- Hard refresh page
- Try incognito/private window

### **Check 3: Function Logs**
- Go to Supabase Dashboard → Functions → Logs
- Check for errors during OPTIONS request
- Should see: `OPTIONS /detect-gis-layers` with 200 status

### **Check 4: Environment Variables**
Ensure these are set in Supabase Dashboard → Project Settings → Edge Functions:
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `SUPABASE_ANON_KEY`

---

## 📊 **Expected Complete Flow**

```
1. Upload DXF file ✅
   └─> Uploads to: project-documents/{project-id}/survey/{timestamp}_{filename}

2. detect-gis-layers function ✅
   └─> OPTIONS request (CORS preflight) → 200 OK
   └─> POST request → Returns: ["PAVEMENT", "ROAD", "KERB", "TREE", "UTILITY"]

3. Layer Mapping Dialog ✅
   └─> User confirms layer mapping

4. extract-gis-data function ✅
   └─> OPTIONS request (CORS preflight) → 200 OK
   └─> POST request → Returns extracted measurements

5. Form Auto-Population ✅
   └─> Survey form filled with extracted data

6. Surveyor Review & Submit ✅
   └─> Surveyor reviews, adds photos, submits
```

---

## 🎯 **Success Criteria**

You'll know it's working when:
- ✅ No CORS errors in browser console
- ✅ Layer Mapping Dialog appears after upload
- ✅ Extracted data populates the form
- ✅ Can see measurements from DXF file
- ✅ Can complete and submit survey

---

## 📞 **Still Having Issues?**

Check the edge function logs in Supabase Dashboard for detailed error messages.

**Common Issues:**
- **404 on storage download**: Bucket name mismatch (should be `project-documents`)
- **403 on storage download**: RLS policies not applied
- **Parse errors**: DXF file format issues
- **Empty layers array**: Layer names don't match expected format
