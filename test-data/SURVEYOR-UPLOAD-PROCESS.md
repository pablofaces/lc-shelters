# 📋 Surveyor Upload Process - Complete Flow

## 🎯 **What Happens After "Upload & Extract Data"**

### **Step 1: File Upload** ✅ (COMPLETED)
- DXF file uploaded to: `project-documents/{project-id}/survey/{timestamp}_{filename}.dxf`
- Storage RLS allows public uploads to `/survey/` folders
- File stored successfully in Supabase Storage

---

### **Step 2: Layer Detection** (NEXT)
**Edge Function:** `detect-gis-layers`

**What it does:**
1. Downloads the uploaded DXF file from storage
2. Parses the DXF content to find all layer names
3. Returns list of detected layers: `['PAVEMENT', 'ROAD', 'KERB', 'TREE', 'UTILITY', ...]`

**Expected Response:**
```json
{
  "layers": ["PAVEMENT", "ROAD", "KERB", "TREE", "UTILITY"],
  "count": 5
}
```

**UI Action:**
- Shows **Layer Mapping Dialog**
- User maps detected layers to required fields:
  - `PAVEMENT` → Pavement Layer
  - `ROAD` → Road Layer
  - `KERB` → Kerb Layer
  - `TREE` → Tree Layer
  - `UTILITY` → Utility Layer (optional)

---

### **Step 3: Layer Mapping Confirmation**
**User Action:** Click "Confirm Mapping" in the dialog

**What happens:**
- Saves layer mapping: `{ "PAVEMENT": "pavement", "ROAD": "road", ... }`
- Proceeds to data extraction

---

### **Step 4: Data Extraction**
**Edge Function:** `extract-gis-data`

**What it does:**
1. Downloads the DXF file again
2. Parses DXF using the confirmed layer mapping
3. Extracts measurements from each layer:

**From PAVEMENT layer:**
- Width (total, effective, minimum)
- Surface type
- Condition

**From ROAD layer:**
- Carriageway width
- Surface type
- Road class

**From KERB layer:**
- Height (mm)
- Type
- Material

**From TREE layer:**
- Count
- Species
- DBH (Diameter at Breast Height)
- Height
- RPA (Root Protection Area)
- Category (BS 5837:2012)
- Positions (x, y coordinates)

**From UTILITY layer (optional):**
- Type (electricity, water, gas)
- Depth
- Owner
- Positions

**Expected Response:**
```json
{
  "data": {
    "measurements": {
      "pavement_width_total": 2.8,
      "pavement_width_effective": 2.5,
      "carriageway_width": 6.5,
      "kerb_height": 125
    },
    "trees": {
      "count": 2,
      "positions": [
        {
          "x": 3.5,
          "y": 1.2,
          "species": "Olea europaea",
          "dbh": 450,
          "height": 6.5,
          "rpa": 5.4,
          "category": "B2"
        },
        {
          "x": 10.2,
          "y": 1.5,
          "species": "Citrus sinensis",
          "dbh": 280,
          "height": 4.2,
          "rpa": 3.36,
          "category": "C1"
        }
      ]
    },
    "utilities": {
      "in_foundation_zone": true,
      "items": [
        {
          "type": "electricity",
          "x": 7.5,
          "y": 1.0,
          "depth": 600,
          "owner": "Enemalta"
        }
      ]
    },
    "confidence": {
      "pavement_width": 0.95,
      "carriageway_width": 0.92,
      "kerb_height": 0.88,
      "tree_count": 1.0
    }
  }
}
```

---

### **Step 5: Data Display & Review**
**UI Action:** Show extracted data in the survey form

**What the surveyor sees:**
1. ✅ **Extraction Success Message**
2. 📊 **Auto-populated form fields** with extracted measurements
3. ⚠️ **Extraction Issues** (if any):
   - Missing layers
   - Low confidence scores
   - Incomplete data
4. 🔧 **Manual Entry Option** - Surveyor can override/complete any fields

**Example Issues:**
- "No measurements could be extracted. Check layer names (PAVEMENT, ROAD, KERB)."
- "No trees found. Ensure TREE layer exists with point features."
- "Low confidence for: kerb_height. Manual review required."

---

### **Step 6: Complete Survey Submission**
**User Action:** Surveyor reviews data and clicks "Submit Survey"

**What happens:**
1. Uploads additional files (photos, PDF report)
2. Calls `submit_surveyor_survey()` RPC function
3. Saves all data to `survey_data` table
4. Updates `surveyor_invitations` status to 'completed'
5. Transitions project status to `SURVEY_COMPLETED`
6. Shows success page

---

## 🔧 **Current Status**

### ✅ **Completed:**
1. File upload to storage
2. RLS policies for public uploads
3. Storage bucket name fixed (`project-documents`)

### 🔄 **Next Steps:**
1. **Deploy edge functions** with updated bucket names:
   ```bash
   npx supabase functions deploy detect-gis-layers
   npx supabase functions deploy extract-gis-data
   ```

2. **Test layer detection** - Should show Layer Mapping Dialog

3. **Confirm mapping** - Should extract data from DXF

4. **Review extracted data** - Should auto-populate form

5. **Submit survey** - Should complete the workflow

---

## 🐛 **Troubleshooting**

### **If Layer Detection Fails:**
- Check edge function logs in Supabase Dashboard
- Verify DXF file has valid layer names
- Ensure layers contain TEXT entities with measurements

### **If Data Extraction Fails:**
- Check layer mapping is correct
- Verify DXF entities have required attributes
- Review extraction confidence scores

### **If Submission Fails:**
- Check RPC function logs
- Verify all required fields are filled
- Ensure photos meet minimum requirement (3+)

---

## 📊 **Expected Data Flow**

```
DXF Upload
    ↓
detect-gis-layers
    ↓
Layer Mapping Dialog
    ↓
extract-gis-data
    ↓
Auto-populate Form
    ↓
Surveyor Review
    ↓
Submit Survey
    ↓
SURVEY_COMPLETED
```

---

## 🎉 **Success Criteria**

Survey submission is successful when:
- ✅ All measurements extracted or manually entered
- ✅ Minimum 3 photos uploaded with directional tags
- ✅ Tree data captured (if trees present)
- ✅ Utility data captured (if utilities present)
- ✅ Survey date provided
- ✅ Project status transitions to `SURVEY_COMPLETED`
