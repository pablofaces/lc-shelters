# 📋 Surveyor Application Requirements

> **Document Version:** 1.0  
> **Last Updated:** February 2026  
> **Status:** Active

---

## 📦 Survey Deliverables Required

### 1. CAD Drawings (.dwg/.dxf)

| Drawing | Scale | Requirements |
|---------|-------|--------------|
| Site Location Plan | 1:2500 | Context and access |
| Block Plan | 1:500 | **RED boundary** (PA Malta requirement) |
| Topographic Survey | 1:50 | Detailed site levels |
| Tree Constraints Plan | BS 5837:2012 | RPA circles, categories |
| Utilities Plan | 1:50 | All underground/overhead services |

### 2. PDF Survey Report

- Survey information & methodology
- Measurements table
- Tree survey schedule (BS 5837:2012 format)
- **Minimum 12 photographs** with captions
- Observations & limitations
- Surveyor certification

### 3. Data Files

- Excel/CSV with coordinates
- Structured measurement data

---

## 📐 Survey Scope & Measurements

### Site Coverage

| Radius | Purpose |
|--------|---------|
| **10m** | Detailed survey |
| **20m** | Block plan context |

### Required Measurements

| Category | Data Points |
|----------|-------------|
| **Pavement** | Width, surface type, condition, gradient |
| **Carriageway** | Width, road class, speed limit |
| **Kerb** | Height (mm), type, condition |
| **Clearances** | To boundaries, trees, furniture, electrical |
| **Levels** | 1m grid topographic survey |

### Infrastructure Survey

- All street furniture (benches, bins, signs, bollards)
- Utilities (electric, water, gas, telecom, drainage)
- Highway markings and signage
- Drainage features (manholes, gullies, channels)
- Lighting columns and CCTV

### Tree Survey (BS 5837:2012)

| Attribute | Description |
|-----------|-------------|
| Species | Scientific and common name |
| DBH | Diameter at Breast Height (cm) |
| Height | Tree height (m) |
| Crown Spread | N/S/E/W measurements |
| RPA | Root Protection Area (m) |
| Category | A/B/C/U quality rating |
| Condition | Good/Fair/Poor/Dead |

### Heritage & Planning Context

- Urban Conservation Area (UCA) status
- Area of Conservation (ACA) status
- Scheduled monument proximity
- Listed building proximity
- Planning zone designation

### Accessibility Assessment

- Tactile paving presence
- Dropped kerbs
- Wheelchair accessibility
- Clear footway width (min 1.5m)

---

## ⏱️ Timeline Requirements

| Milestone | Duration |
|-----------|----------|
| Survey delivery deadline | **30 calendar days** |
| Magic link expiry | 30 days from invitation |
| Extension request | Available via expired link |
| Extension period options | 14 or 30 days |
| Council approval required | For all extensions |

---

## 📁 File Format Standards

### CAD Files

| Specification | Requirement |
|---------------|-------------|
| **Format** | DXF (AutoCAD 2018+, ASCII, UTF-8) or DWG |
| **Units** | Metric (meters) |
| **Coordinate System** | WGS84 or Malta Grid |
| **Max file size** | 50MB per file |

### Layer Naming Convention (ISO 13567)

```
SV-PAVEMENT-EXIST  or  PAVEMENT
SV-ROAD-EXIST      or  ROAD
SV-KERB-EXIST      or  KERB
SV-TREE-EXIST      or  TREE
SV-UTILITY-EXIST   or  UTILITY
SV-BUILDING-EXIST  or  BUILDING
SV-BOUNDARY-EXIST  or  BOUNDARY
SV-DRAINAGE-EXIST  or  DRAINAGE
```

### Photo Requirements

| Specification | Requirement |
|---------------|-------------|
| **Minimum** | 12 photographs |
| **Format** | JPEG |
| **Views required** | All cardinal directions, site context, specific features |
| **Captions** | Required for each photo |

---

## ✅ Compliance Checklists

### PA Malta Requirements

- [ ] Block plan with RED boundary line
- [ ] Site location plan
- [ ] Topographic survey
- [ ] Tree survey (if trees present)
- [ ] Utilities survey
- [ ] Heritage context assessment

### Transport Malta Requirements

- [ ] Road classification
- [ ] Speed limit documentation
- [ ] Sightline assessment
- [ ] Traffic impact consideration
- [ ] Pedestrian flow analysis

### Outdoor Media Requirements

- [ ] Visibility assessment
- [ ] Sightline clearances
- [ ] Illumination considerations
- [ ] Size/placement constraints

---

## 🔐 Access & Security

| Feature | Specification |
|---------|---------------|
| Access method | Magic link (token-based) |
| Authentication | None required (public link) |
| Token validity | 30 days |
| Upload path | `tenant_id/project_id/survey/` |
| File storage | Supabase Storage (project-documents bucket) |

---

## 📊 Data Entry Form Fields

### Site Measurements

| Field | Unit |
|-------|------|
| Pavement width | m |
| Carriageway width | m |
| Kerb height | mm |
| Gradient | % |
| Clear footway width | m |

### Clearances

| Field | Unit |
|-------|------|
| Distance to nearest tree | m |
| Distance to property boundary | m |
| Distance to electrical infrastructure | m |
| Distance to street furniture | m |

### Utilities Checklist

- [ ] Electricity (overhead/underground)
- [ ] Water main
- [ ] Gas main
- [ ] Telecommunications
- [ ] Drainage/sewerage
- [ ] Street lighting

### Heritage Designations

- [ ] Urban Conservation Area (UCA)
- [ ] Area of Conservation (ACA)
- [ ] Scheduled Monument nearby
- [ ] Listed Building nearby

---

## 📱 UI/UX Requirements

| Feature | Description |
|---------|-------------|
| Progress indicator | Shows completion status |
| Countdown timer | 30-day deadline visible |
| File upload | With category selection |
| Photo upload | With tagging (general, north, south, east, west, detail) |
| Extension request | Form on expired link |
| Responsive design | Mobile-friendly |
| Touch-friendly | Optimized data entry |

---

## 🔗 Related Documents

- **Database Schema:** `supabase/migrations/20241024_surveyor_module.sql`
- **RPC Functions:** `supabase/migrations/20241024_surveyor_rpc_functions.sql`
- **Type Definitions:** `src/domain/entities/surveyor.ts`
- **Survey Standards:** `docs/SURVEY_STANDARDS_SPECIFICATION.md`
- **Implementation Status:** `SURVEYOR_MODULE_IMPLEMENTATION.md`

---

## 📞 Standards References

| Standard | Application |
|----------|-------------|
| **ISO 17123** | Geodetic instrument testing |
| **ISO 13567** | CAD layer organization |
| **BS 5837:2012** | Tree surveys |
| **RICS Geomatics** | Surveying guidelines |
| **OGC Standards** | GeoJSON, GIS formats |
| **PA Malta** | Planning application requirements |
| **Transport Malta** | Road and traffic standards |
