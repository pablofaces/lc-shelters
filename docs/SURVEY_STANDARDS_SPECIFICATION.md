# Survey Standards & File Delivery Specification

## Overview
This specification defines the technical standards and file delivery requirements for land surveys submitted to the Pure Beginning Place platform. These standards are based on international best practices and ensure consistency, quality, and automated data extraction.

---

## 1. International Standards Compliance

### 1.1 Survey Standards
- **ISO 17123** - Field procedures for testing geodetic and surveying instruments
- **ISO 19107** - Spatial schema for geographic information
- **BS 5837:2012** - Trees in relation to design, demolition and construction
- **RICS Geomatics Standards** - Royal Institution of Chartered Surveyors guidelines

### 1.2 CAD Standards
- **ISO 13567** - Technical product documentation - Organization and naming of layers for CAD
- **BS 1192** - Collaborative production of architectural, engineering and construction information
- **AIA CAD Layer Guidelines** - American Institute of Architects layer naming

### 1.3 GIS Standards
- **ISO 19115** - Geographic information - Metadata
- **OGC Standards** - Open Geospatial Consortium (GeoJSON, WFS, etc.)
- **INSPIRE Directive** - Infrastructure for Spatial Information in Europe

---

## 2. File Format Standards

### 2.1 Primary Deliverable Formats

#### CAD Files (Required)
- **Format:** DXF (Drawing Exchange Format) - ASCII version
- **Version:** AutoCAD 2018 DXF or newer
- **Units:** Metric (meters)
- **Coordinate System:** WGS84 (EPSG:4326) or Malta Grid (EPSG:3857)
- **File Size:** Maximum 50MB per file
- **Encoding:** UTF-8

#### Alternative Formats (Accepted)
- **DWG:** AutoCAD 2018 or newer (will be converted to DXF)
- **GeoJSON:** RFC 7946 compliant
- **Shapefile:** ESRI Shapefile format with all components (.shp, .shx, .dbf, .prj)

### 2.2 Documentation (Required)
- **Survey Report:** PDF/A format
- **Metadata:** XML or JSON format
- **Photographs:** JPEG with EXIF data (min 3, max 50)
- **Data Tables:** CSV or Excel (.xlsx)

---

## 3. Layer Naming Convention (ISO 13567 Based)

### 3.1 Standard Layer Structure
Format: `[DISCIPLINE]-[ELEMENT]-[STATUS]`

Example: `SV-PAVEMENT-EXIST` (Survey-Pavement-Existing)

### 3.2 Required Layers

#### **SV-PAVEMENT-EXIST** or **PAVEMENT**
- **Type:** Polyline or Polygon
- **Purpose:** Pavement/footway boundaries
- **Attributes:**
  - `WIDTH` (numeric, meters)
  - `SURFACE_TYPE` (text: "Asphalt", "Concrete", "Paving", "Other")
  - `CONDITION` (text: "Good", "Fair", "Poor")

#### **SV-ROAD-EXIST** or **ROAD**
- **Type:** Polyline or Polygon
- **Purpose:** Carriageway boundaries
- **Attributes:**
  - `WIDTH` (numeric, meters)
  - `SURFACE_TYPE` (text)
  - `ROAD_CLASS` (text: "Primary", "Secondary", "Tertiary")

#### **SV-KERB-EXIST** or **KERB**
- **Type:** Polyline
- **Purpose:** Kerb/curb lines
- **Attributes:**
  - `HEIGHT` (numeric, millimeters)
  - `TYPE` (text: "Dropped", "Standard", "Raised")
  - `MATERIAL` (text: "Concrete", "Stone", "Other")

#### **SV-TREE-EXIST** or **TREE**
- **Type:** Point or Block
- **Purpose:** Tree locations
- **Attributes (BS 5837:2012):**
  - `SPECIES` (text: Scientific or common name)
  - `DBH` (numeric, centimeters) - Diameter at Breast Height
  - `HEIGHT` (numeric, meters)
  - `CROWN_SPREAD` (numeric, meters)
  - `RPA` (numeric, meters) - Root Protection Area radius
  - `CATEGORY` (text: "A", "B", "C", "U") - BS 5837 quality category
  - `CONDITION` (text: "Good", "Fair", "Poor", "Dead")

### 3.3 Optional Layers

#### **SV-UTILITY-EXIST** or **UTILITY**
- **Type:** Point or Line
- **Attributes:**
  - `TYPE` (text: "Electric", "Water", "Sewer", "Gas", "Telecom")
  - `DEPTH` (numeric, meters)
  - `OWNER` (text: Utility company name)

#### **SV-BUILDING-EXIST** or **BUILDING**
- **Type:** Polygon
- **Attributes:**
  - `HEIGHT` (numeric, meters)
  - `USE` (text: "Residential", "Commercial", etc.)
  - `STOREYS` (numeric)

#### **SV-BOUNDARY-EXIST** or **BOUNDARY**
- **Type:** Polyline
- **Attributes:**
  - `TYPE` (text: "Property", "Site", "Cadastral")
  - `LEGAL` (boolean: true/false)

#### **SV-DRAINAGE-EXIST** or **DRAINAGE**
- **Type:** Point (manholes/gullies) or Line (pipes)
- **Attributes:**
  - `TYPE` (text: "Manhole", "Gully", "Pipe")
  - `DIAMETER` (numeric, millimeters)
  - `INVERT_LEVEL` (numeric, meters)

#### **SV-FURNITURE-EXIST** or **FURNITURE**
- **Type:** Point or Block
- **Attributes:**
  - `TYPE` (text: "Bench", "Bin", "Sign", "Bollard", etc.)
  - `MATERIAL` (text)

---

## 4. Coordinate Reference Systems

### 4.1 Accepted Systems
- **WGS84** (EPSG:4326) - World Geodetic System 1984
- **Malta Grid** (EPSG:3857) - Web Mercator
- **Local Grid** - Must be documented with transformation parameters

### 4.2 Requirements
- All coordinates in decimal degrees or meters
- Coordinate system must be specified in:
  - DXF: Custom property or metadata
  - GeoJSON: `crs` property
  - Shapefile: `.prj` file (required)

### 4.3 Elevation Data
- **Datum:** Malta Mean Sea Level or specified local datum
- **Format:** Orthometric heights (meters above datum)
- **Accuracy:** ±10mm for critical measurements

---

## 5. Attribute Standards

### 5.1 Required Attributes
All features must include:
- `LAYER` - Layer name
- `SURVEY_DATE` - Date of survey (YYYY-MM-DD)
- `SURVEYOR` - Surveyor name or company
- `ACCURACY` - Measurement accuracy (±mm)

### 5.2 Attribute Data Types
- **Text:** Maximum 255 characters, UTF-8 encoding
- **Numeric:** Decimal format (e.g., 3.14)
- **Boolean:** true/false or 1/0
- **Date:** ISO 8601 format (YYYY-MM-DD)

### 5.3 Attribute Naming
- Use UPPERCASE for attribute names
- Use underscores for spaces (e.g., `TREE_HEIGHT`)
- No special characters except underscore
- Maximum 31 characters (Shapefile limitation)

---

## 6. Measurement Standards

### 6.1 Accuracy Requirements
- **Horizontal:** ±10mm for critical features
- **Vertical:** ±10mm for levels
- **Distance:** ±5mm per 10m
- **Angles:** ±5 seconds

### 6.2 Survey Grid
- **Topographic levels:** 1m x 1m grid minimum
- **Detailed areas:** 0.5m x 0.5m grid
- **Critical features:** Spot levels as required

### 6.3 Measurement Units
- **Distance:** Meters (m)
- **Height/Elevation:** Meters (m)
- **Diameter:** Centimeters (cm) or Millimeters (mm)
- **Area:** Square meters (m²)
- **Angles:** Decimal degrees (°)

---

## 7. Quality Assurance

### 7.1 File Validation Checklist
- [ ] All required layers present
- [ ] Layer names follow standard convention
- [ ] All required attributes populated
- [ ] Coordinate system specified
- [ ] Units are metric
- [ ] No duplicate features
- [ ] No gaps or overlaps in polygons
- [ ] All text is readable (height 0.1-0.5 units)
- [ ] File size within limits (<50MB)

### 7.2 Data Quality Checks
- [ ] Survey date within project timeline
- [ ] Measurements within expected ranges
- [ ] Tree DBH matches height (realistic proportions)
- [ ] Kerb heights reasonable (50-200mm)
- [ ] Pavement widths adequate (>1.2m)
- [ ] No orphaned attributes

### 7.3 Metadata Requirements
Include in survey report or metadata file:
- Survey date and time
- Surveyor name and qualifications
- Equipment used (make, model, serial number)
- Coordinate system and datum
- Accuracy statement
- Weather conditions
- Limitations and exclusions

---

## 8. File Naming Convention

### 8.1 Standard Format
`[PROJECT_ID]_[SURVEY_TYPE]_[DATE]_[VERSION].[ext]`

**Examples:**
- `PROJ001_TOPO_20241024_V01.dxf`
- `PROJ001_TREE_20241024_V01.geojson`
- `PROJ001_REPORT_20241024_V01.pdf`

### 8.2 Components
- **PROJECT_ID:** Unique project identifier (provided by client)
- **SURVEY_TYPE:** TOPO, TREE, UTILITY, BOUNDARY, etc.
- **DATE:** YYYYMMDD format
- **VERSION:** V01, V02, etc. (for revisions)

---

## 9. Submission Package

### 9.1 Complete Deliverable Set
1. **CAD File** (DXF/DWG)
   - All layers and attributes
   - Proper coordinate system
   - Clean geometry

2. **GIS File** (Optional but recommended)
   - GeoJSON or Shapefile
   - Same data as CAD
   - Includes .prj file

3. **Survey Report** (PDF)
   - Methodology
   - Equipment list
   - Accuracy statement
   - Observations
   - Limitations

4. **Photographs** (JPEG)
   - Minimum 3 directional views
   - EXIF data preserved
   - Labeled with location/direction

5. **Data Tables** (CSV/Excel)
   - Tree schedule
   - Utility schedule
   - Measurements table

6. **Metadata** (XML/JSON)
   - Survey information
   - Coordinate system
   - Accuracy details

### 9.2 Packaging
- Compress all files into single ZIP archive
- ZIP filename: `[PROJECT_ID]_SURVEY_[DATE].zip`
- Maximum archive size: 100MB
- Include README.txt with file list

---

## 10. Automated Validation

### 10.1 System Checks
Upon upload, the system will automatically validate:
- ✓ File format compatibility
- ✓ Layer presence and naming
- ✓ Required attributes
- ✓ Coordinate system
- ✓ Measurement units
- ✓ Data completeness

### 10.2 Confidence Scoring
The system assigns confidence scores:
- **90-100%:** Fully compliant, all standards met
- **70-89%:** Minor issues, data usable
- **50-69%:** Significant issues, manual review needed
- **<50%:** Non-compliant, resubmission required

### 10.3 Validation Report
System generates report showing:
- Compliance status for each standard
- Missing or incorrect data
- Recommendations for improvement
- Extraction confidence scores

---

## 11. Best Practices

### 11.1 Before Survey
- Obtain project specification
- Verify coordinate system requirements
- Calibrate equipment
- Plan survey extent (10m radius minimum)

### 11.2 During Survey
- Record metadata (date, time, conditions)
- Take reference photographs
- Note any limitations or obstructions
- Verify measurements on-site

### 11.3 Data Processing
- Use standard layer names
- Populate all required attributes
- Clean geometry (remove duplicates, close polygons)
- Validate coordinate system
- Run quality checks

### 11.4 Before Submission
- Review against this specification
- Run file validation
- Check file sizes
- Test file opens correctly
- Include all required documents

---

## 12. Common Issues & Solutions

### Issue: "Layer not found"
**Solution:** Use standard layer names (SV-PAVEMENT-EXIST or PAVEMENT)

### Issue: "Missing attributes"
**Solution:** Ensure HEIGHT, WIDTH, DBH attributes are populated

### Issue: "Coordinate system unknown"
**Solution:** Include .prj file or specify in metadata

### Issue: "Low confidence score"
**Solution:** Add more attributes, use standard names, include metadata

### Issue: "File too large"
**Solution:** Split into multiple files or reduce detail outside survey area

---

## 13. Training & Support

### 13.1 Resources
- **Specification Document:** This document
- **Layer Template:** Download standard DXF template
- **Sample Files:** Example compliant surveys
- **Video Tutorials:** Layer naming and attribute setup

### 13.2 Technical Support
- **Email:** support@purebeginningplace.com
- **Documentation:** https://docs.purebeginningplace.com
- **File Review:** Submit for pre-validation before final delivery

---

## 14. Version History

| Version | Date | Changes |
|---------|------|---------|
| 1.0 | 2024-10-24 | Initial specification |
| | | - ISO standards compliance |
| | | - Layer naming convention |
| | | - Attribute standards |
| | | - Quality assurance criteria |

---

## 15. Appendices

### Appendix A: Quick Reference Card
```
REQUIRED LAYERS:
✓ SV-PAVEMENT-EXIST (or PAVEMENT) - with WIDTH attribute
✓ SV-ROAD-EXIST (or ROAD) - with WIDTH attribute
✓ SV-KERB-EXIST (or KERB) - with HEIGHT attribute (mm)
✓ SV-TREE-EXIST (or TREE) - with SPECIES, DBH, RPA attributes

COORDINATE SYSTEM: WGS84 or Malta Grid
UNITS: Meters
FORMAT: DXF (AutoCAD 2018+) or GeoJSON
ACCURACY: ±10mm
```

### Appendix B: Attribute Quick Reference
```
PAVEMENT: WIDTH (m), SURFACE_TYPE, CONDITION
ROAD: WIDTH (m), SURFACE_TYPE, ROAD_CLASS
KERB: HEIGHT (mm), TYPE, MATERIAL
TREE: SPECIES, DBH (cm), HEIGHT (m), RPA (m), CATEGORY
UTILITY: TYPE, DEPTH (m), OWNER
```

### Appendix C: File Naming Examples
```
PROJ001_TOPO_20241024_V01.dxf
PROJ001_TREE_20241024_V01.geojson
PROJ001_REPORT_20241024_V01.pdf
PROJ001_PHOTOS_20241024.zip
PROJ001_SURVEY_20241024.zip (complete package)
```

---

## Contact & Feedback

For questions, clarifications, or suggestions for improving this specification:
- **Email:** standards@purebeginningplace.com
- **Phone:** +356 XXXX XXXX
- **Web:** https://purebeginningplace.com/survey-standards

---

**Document Control:**
- **Document ID:** PBP-SURVEY-STD-001
- **Version:** 1.0
- **Date:** 2024-10-24
- **Status:** Active
- **Review Date:** 2025-10-24
- **Owner:** Technical Standards Committee
