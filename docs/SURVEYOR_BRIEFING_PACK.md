# Surveyor Briefing Pack
## Pure Beginning Place - Bus Shelter Installation Project

---

## Welcome

Thank you for accepting this survey commission. This briefing pack contains everything you need to complete the survey to our technical standards.

**Important:** Please read this entire document before starting your survey.

---

## 1. Quick Start Checklist

Before you begin:
- [ ] Read this briefing pack
- [ ] Download the Survey Standards Specification
- [ ] Download the DXF layer template (if using CAD)
- [ ] Verify your equipment is calibrated
- [ ] Note the project deadline (30 days from invitation)
- [ ] Save the project ID and survey link

---

## 2. Survey Scope

### 2.1 Primary Survey Area
- **Radius:** 10m from proposed shelter location (detailed survey)
- **Extended Radius:** 20m for block plan and context

### 2.2 What to Survey
✅ **Pavement/Footway:**
- Total width, effective width, minimum width
- Surface type and condition
- Cross-fall and longitudinal gradients

✅ **Carriageway/Road:**
- Width measurements
- Surface type
- Road classification

✅ **Kerbs:**
- Height (in millimeters)
- Type (Dropped/Standard/Raised)
- Material

✅ **Trees:**
- All trees within 10m
- Species, DBH, height, crown spread
- Root Protection Area (RPA)
- BS 5837:2012 category (A/B/C/U)
- Condition assessment

✅ **Utilities:**
- Visible utilities and services
- Manholes and gullies (with distances)
- Underground services (if detectable)

✅ **Street Furniture:**
- Benches, bins, signs, bollards, etc.
- Distances from proposed location

✅ **Drainage:**
- Surface water drainage
- Ponding observations
- Gully locations

✅ **Heritage Context:**
- UCA (Urban Conservation Area)
- ACA (Area of Archaeological Importance)
- Scheduled properties nearby

✅ **Visibility:**
- Sightlines (30m, 50m, 100m)
- Obstructions

✅ **Accessibility:**
- Dropped kerbs
- Tactile paving
- Headroom clearances

---

## 3. Technical Standards

### 3.1 Standards Compliance
Your survey must comply with:
- **ISO 17123** - Geodetic instruments
- **ISO 13567** - CAD layer organization
- **BS 5837:2012** - Tree surveys
- **RICS Geomatics** - Surveying standards

**📄 Full specification:** `SURVEY_STANDARDS_SPECIFICATION.md`

### 3.2 Accuracy Requirements
- **Horizontal:** ±10mm
- **Vertical:** ±10mm
- **Distance:** ±5mm per 10m
- **Angles:** ±5 seconds

### 3.3 Coordinate System
Use one of:
- **WGS84** (EPSG:4326) - Preferred
- **Malta Grid** (EPSG:3857)
- **Local Grid** - Document transformation parameters

### 3.4 Units
- **All measurements in METRIC**
- Distance: meters (m)
- Height: meters (m)
- Kerb height: millimeters (mm)
- Tree DBH: centimeters (cm)

---

## 4. File Delivery Requirements

### 4.1 CAD File (Required)
**Format:** DXF (AutoCAD 2018 or newer, ASCII)

**Required Layers:**
```
SV-PAVEMENT-EXIST (or PAVEMENT)
  - Attributes: WIDTH, SURFACE_TYPE, CONDITION

SV-ROAD-EXIST (or ROAD)
  - Attributes: WIDTH, SURFACE_TYPE, ROAD_CLASS

SV-KERB-EXIST (or KERB)
  - Attributes: HEIGHT (mm), TYPE, MATERIAL

SV-TREE-EXIST (or TREE)
  - Attributes: SPECIES, DBH (cm), HEIGHT (m), RPA (m), CATEGORY, CONDITION
```

**Optional but Recommended:**
- SV-UTILITY-EXIST
- SV-BUILDING-EXIST
- SV-BOUNDARY-EXIST
- SV-DRAINAGE-EXIST
- SV-FURNITURE-EXIST

**📄 Download template:** `Survey_Template.dxf`

### 4.2 GIS File (Optional but Recommended)
- **GeoJSON** (RFC 7946) or **Shapefile** with .prj file
- Same data as CAD file
- Enables automated data extraction

### 4.3 Survey Report (Required)
**Format:** PDF

**Must include:**
- Survey methodology
- Equipment list (make, model, serial numbers)
- Accuracy statement
- Coordinate system used
- Weather conditions
- Observations and limitations
- Tree schedule (if trees present)
- Measurements table
- Photograph index

### 4.4 Photographs (Required)
- **Minimum:** 3 directional views (N, S, E, W, or similar)
- **Format:** JPEG with EXIF data preserved
- **Naming:** Include direction (e.g., `PROJ001_NORTH.jpg`)
- **Quality:** High resolution, well-lit

### 4.5 Data Files (Required)
- **Format:** CSV or Excel (.xlsx)
- **Contents:**
  - Coordinate list
  - Tree schedule
  - Measurements table

### 4.6 Metadata (Required)
**Format:** Text file or JSON

**Include:**
- Survey date and time
- Surveyor name and qualifications
- Equipment used
- Coordinate system
- Accuracy statement
- Weather conditions

---

## 5. File Naming Convention

Use this format:
```
[PROJECT_ID]_[TYPE]_[DATE]_[VERSION].[ext]

Examples:
PROJ001_TOPO_20241024_V01.dxf
PROJ001_TREE_20241024_V01.csv
PROJ001_REPORT_20241024_V01.pdf
PROJ001_NORTH_20241024.jpg
```

**Complete package:**
```
PROJ001_SURVEY_20241024.zip
├── PROJ001_TOPO_20241024_V01.dxf
├── PROJ001_TOPO_20241024_V01.geojson
├── PROJ001_REPORT_20241024_V01.pdf
├── PROJ001_TREE_20241024_V01.csv
├── PROJ001_METADATA_20241024.txt
├── PROJ001_NORTH_20241024.jpg
├── PROJ001_SOUTH_20241024.jpg
├── PROJ001_EAST_20241024.jpg
└── PROJ001_WEST_20241024.jpg
```

---

## 6. Tree Survey Requirements (BS 5837:2012)

### 6.1 Measurements
For each tree within 10m:
- **Species:** Common and Latin name (if known)
- **DBH:** Diameter at Breast Height (1.5m above ground) in cm
- **Height:** Total tree height in meters
- **Crown Spread:** N, S, E, W measurements in meters
- **First Branch Height:** Height to first significant branch
- **RPA:** Root Protection Area radius (typically 12 × DBH)

### 6.2 BS 5837:2012 Category
Assign quality category:
- **Category A:** High quality, 40+ years life expectancy
- **Category B:** Moderate quality, 20+ years life expectancy
- **Category C:** Low quality, 10+ years life expectancy, or young
- **Category U:** Unsuitable for retention (dead, dying, dangerous)

### 6.3 Condition Assessment
- **Good:** Healthy, no significant defects
- **Fair:** Some defects but manageable
- **Poor:** Significant defects, limited life expectancy
- **Dead:** Dead or dying

### 6.4 Additional Notes
Document:
- Visible defects (cavities, decay, cracks)
- Lean or structural issues
- Root damage or exposure
- Recommendations for retention/removal

---

## 7. Survey Submission Process

### 7.1 Upload via Platform
1. Log in using your unique survey link
2. Upload CAD file (DXF/DWG)
3. System will detect layers automatically
4. **Map your layers** if names don't match standard
5. System extracts data automatically
6. Review extracted data
7. Upload remaining files (PDF, photos, CSV)
8. Submit survey

### 7.2 Layer Mapping
If your layer names don't match our standards:
- System will show a mapping dialog
- Map your layers to our standard names
- Example: Your "FOOTPATH" → Our "PAVEMENT"
- System will remember your preferences

### 7.3 Automated Validation
System checks:
- ✓ File format
- ✓ Layer presence
- ✓ Required attributes
- ✓ Coordinate system
- ✓ Measurement units
- ✓ Data completeness

**Confidence Score:**
- 90-100%: Excellent, fully compliant
- 70-89%: Good, minor issues
- 50-69%: Needs review
- <50%: Resubmission required

---

## 8. Quality Checklist

Before submission, verify:

**File Quality:**
- [ ] All required layers present
- [ ] Layer names follow standard (or mapped)
- [ ] All required attributes populated
- [ ] Coordinate system specified
- [ ] Units are metric
- [ ] No duplicate features
- [ ] No gaps or overlaps in polygons
- [ ] Text is readable (0.1-0.5 units height)
- [ ] File size < 50MB

**Data Quality:**
- [ ] Survey date correct
- [ ] Measurements realistic
- [ ] Tree data complete (if trees present)
- [ ] Kerb heights reasonable (50-200mm)
- [ ] Pavement widths adequate (>1.2m)
- [ ] All photographs included
- [ ] Metadata complete

**Documentation:**
- [ ] Survey report complete
- [ ] Equipment list included
- [ ] Accuracy statement present
- [ ] Observations documented
- [ ] Limitations noted

---

## 9. Common Issues & Solutions

### Issue: "Layer not found"
**Solution:** Use standard layer names or use the layer mapping dialog

### Issue: "Missing attributes"
**Solution:** Ensure HEIGHT, WIDTH, DBH attributes are populated in your CAD file

### Issue: "Coordinate system unknown"
**Solution:** Include .prj file (Shapefile) or specify in metadata

### Issue: "Low confidence score"
**Solution:** Add more attributes, use standard names, include complete metadata

### Issue: "File too large"
**Solution:** Remove unnecessary detail outside 20m radius, or split into multiple files

---

## 10. Timeline & Deadlines

- **Survey Period:** 30 calendar days from invitation
- **Extension Requests:** Available if needed (requires approval)
- **Link Expiry:** 30 days (extension link provided if expired)

**Recommended Schedule:**
- Days 1-3: Site visit and data collection
- Days 4-7: Data processing and CAD preparation
- Days 8-10: Report writing and photo organization
- Days 11-14: Quality checks and submission

---

## 11. Support & Resources

### 11.1 Documentation
- **Survey Standards:** `SURVEY_STANDARDS_SPECIFICATION.md`
- **File Specification:** `SURVEY_FILE_SPECIFICATION.md`
- **Layer Template:** `Survey_Template.dxf`
- **Sample Survey:** `Sample_Survey.zip`

### 11.2 Technical Support
- **Email:** surveyor-support@purebeginningplace.com
- **Phone:** +356 XXXX XXXX
- **Hours:** Monday-Friday, 9:00-17:00 CET

### 11.3 Pre-Submission Review
Send your files for review before final submission:
- **Email:** pre-review@purebeginningplace.com
- We'll check compliance and provide feedback
- Helps avoid resubmission

---

## 12. Payment & Invoicing

- **Payment Terms:** As per your agreement
- **Invoice Submission:** After survey approval
- **Required:** Include project ID on invoice

---

## 13. Professional Standards

### 13.1 Code of Conduct
- Maintain professional standards
- Ensure accuracy and honesty
- Document limitations clearly
- Follow health & safety protocols

### 13.2 Insurance
- Professional indemnity insurance required
- Public liability insurance required
- Provide certificates if requested

### 13.3 Data Protection
- Handle project data confidentially
- Do not share with third parties
- Delete data after project completion

---

## 14. Quick Reference Card

```
SURVEY SCOPE: 10m radius (detailed), 20m (context)
ACCURACY: ±10mm horizontal/vertical
COORDINATE SYSTEM: WGS84 or Malta Grid
UNITS: Metric (meters)
DEADLINE: 30 days from invitation

REQUIRED DELIVERABLES:
✓ DXF file with standard layers
✓ Survey report (PDF)
✓ Photographs (min 3)
✓ Data tables (CSV/Excel)
✓ Metadata

REQUIRED LAYERS:
✓ PAVEMENT (with WIDTH)
✓ ROAD (with WIDTH)
✓ KERB (with HEIGHT in mm)
✓ TREE (with SPECIES, DBH, RPA, CATEGORY)

TREE SURVEY: BS 5837:2012
- DBH, Height, Crown Spread, RPA
- Category A/B/C/U
- Condition: Good/Fair/Poor/Dead

SUPPORT: surveyor-support@purebeginningplace.com
```

---

## 15. Acknowledgment

By proceeding with this survey, you confirm:
- [ ] I have read and understood this briefing pack
- [ ] I have reviewed the technical standards
- [ ] I have the necessary equipment and qualifications
- [ ] I will deliver to the specified standards
- [ ] I understand the 30-day deadline

---

**Document Version:** 1.0  
**Date:** 2024-10-24  
**Valid For:** All surveys commissioned from this date

**Questions?** Contact us at surveyor-support@purebeginningplace.com

---

**Good luck with your survey!** 🎯
