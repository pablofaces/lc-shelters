# Test Files for Surveyor Upload

## 📁 Files Created

### 1. **sample-bus-shelter-survey.dxf** (CAD File)
A complete DXF file with all required ISO 13567 layers:

**Layers Included:**
- ✅ **PAVEMENT** - Width: 2.8m, Surface: Concrete Paving, Condition: Good
- ✅ **ROAD** - Width: 6.5m, Surface: Asphalt, Class: Local Distributor
- ✅ **KERB** - Height: 125mm, Type: Half Battered, Material: Concrete
- ✅ **TREE** - 2 trees with full BS 5837:2012 data
  - Tree-01: Olive (Olea europaea), DBH: 450mm, Height: 6.5m, RPA: 5.4m, Category: B2
  - Tree-02: Orange (Citrus sinensis), DBH: 280mm, Height: 4.2m, RPA: 3.36m, Category: C1
- ✅ **UTILITY** - Electricity cable at 600mm depth, 2 manholes

**Measurements:**
- Pavement width: 2.8m (effective width for pedestrian clearance)
- Carriageway width: 6.5m
- Kerb height: 125mm
- Proposed shelter location: 2.0m x 1.8m footprint
- Distance to nearest tree: ~3.0m
- Distance to electrical supply: Available within 15m

**Scale:** 1:50  
**Date:** 2025-10-30  
**Surveyor:** Test Surveyor Ltd

---

## 🧪 How to Test

### Upload to Survey Portal:

1. **Access the survey link** from the invitation email
2. **Upload CAD file**: `sample-bus-shelter-survey.dxf`
3. **Upload photos**: Use any 3+ site photos (North, South, East, West views)
4. **Fill survey form** with measurements from the CAD file:
   - Pavement width total: 2.8m
   - Pavement width effective: 2.5m
   - Carriageway width: 6.5m
   - Kerb height: 125mm
   - Distance to nearest tree: 3.0m
   - Trees within 5m: 2
   - Trees RPA conflict: No

5. **Submit survey** - Should transition project to `SURVEY_COMPLETED`

---

## 📊 Expected Platform Behavior

Once uploaded, the platform should:
- ✅ Auto-detect CAD layers (PAVEMENT, ROAD, KERB, TREE, UTILITY)
- ✅ Extract measurements from layer attributes
- ✅ Validate tree RPA circles against proposed shelter location
- ✅ Generate compliance checklist for PA Malta requirements
- ✅ Calculate suitability score
- ✅ Display in Site Evaluation page for Faces review

---

## 🔧 Additional Test Files Needed

For complete testing, you may also want:
- **PDF Survey Report** - Create a simple PDF with measurements table
- **Site Photos** - 3+ JPEG images labeled with directional tags
- **Tree Survey Schedule** - Excel/CSV with tree inventory (optional)

You can use any images for photos - they just need to be JPEG format.

---

## 📝 Notes

- This is a **realistic test file** with Malta-specific data
- All measurements are in metric (meters, millimeters)
- Tree species are common in Malta (Olive, Orange)
- Utility data includes Enemalta (Malta's electricity provider)
- Complies with ISO 13567 CAD layer naming standards
- Follows BS 5837:2012 tree survey methodology
