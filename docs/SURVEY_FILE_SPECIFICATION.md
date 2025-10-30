# Survey File Specification for GIS Auto-Extraction

## Overview
To enable automatic data extraction from your survey files, please follow these layer naming conventions and file structure requirements.

## Supported File Formats

### Primary Formats (Auto-Extraction Supported)
- **DXF** (AutoCAD Drawing Exchange Format) - Recommended
- **GeoJSON** - Recommended for web-based workflows
- **Shapefile** (.shp + .shx + .dbf) - Coming soon

### Accepted but Manual Review Required
- **DWG** (AutoCAD Drawing) - Will be converted to DXF
- **PDF** - For reference only, no auto-extraction

## Required Layer Naming Conventions

### Critical Layers (Required for Auto-Extraction)

#### 1. PAVEMENT or FOOTWAY
- **Type:** Polyline or Polygon
- **Purpose:** Pavement boundaries for width calculation
- **Attributes:**
  - `WIDTH` (optional) - Pavement width in meters
  - `SURFACE_TYPE` (optional) - e.g., "Asphalt", "Concrete"

#### 2. ROAD or CARRIAGEWAY
- **Type:** Polyline or Polygon
- **Purpose:** Road/carriageway boundaries
- **Attributes:**
  - `WIDTH` (optional) - Road width in meters

#### 3. KERB
- **Type:** Polyline
- **Purpose:** Kerb lines
- **Attributes:**
  - `HEIGHT` (required) - Kerb height in millimeters (e.g., 150)
  - Alternative: Include text label "KERB 150MM" or "KH:150"

#### 4. TREE or VEGETATION
- **Type:** Point or Block Insert
- **Purpose:** Tree locations
- **Attributes:**
  - `SPECIES` (optional) - Tree species name
  - `DBH` (optional) - Diameter at Breast Height in cm
  - `RPA` (optional) - Root Protection Area radius in meters

### Optional Layers (Enhance Data Quality)

#### 5. UTILITY, SERVICES, ELECTRIC, WATER, SEWER
- **Type:** Point or Line
- **Purpose:** Utility locations
- **Attributes:**
  - `TYPE` - Utility type (e.g., "Electric", "Water", "Sewer")
  - `DEPTH` (optional) - Depth in meters

#### 6. BUILDING
- **Type:** Polygon
- **Purpose:** Building footprints for setback calculations

#### 7. BOUNDARY
- **Type:** Polyline or Polygon
- **Purpose:** Property/site boundaries

#### 8. DRAINAGE
- **Type:** Point (manholes, gullies) or Line (pipes)
- **Attributes:**
  - `TYPE` - "Manhole", "Gully", "Pipe"

## Text Labels and Annotations

### Kerb Height
If not using attributes, include text labels:
- Format: `KERB 150MM` or `KH:150` or `KERB HEIGHT: 150MM`
- Place near kerb line

### Measurements
Include dimension text for:
- Pavement widths
- Clearances
- Setbacks

## File Structure Requirements

### DXF Files
```
✅ Use metric units (meters)
✅ Include all layers in single file
✅ Use standard layer names (see above)
✅ Include block attributes for trees/utilities
✅ Text height: 0.1 to 0.5 units
✅ Coordinate system: WGS84 or local grid
```

### GeoJSON Files
```json
{
  "type": "FeatureCollection",
  "features": [
    {
      "type": "Feature",
      "geometry": {
        "type": "Point",
        "coordinates": [14.5000, 35.9000]
      },
      "properties": {
        "layer": "TREE",
        "species": "Oak",
        "dbh": 45,
        "rpa": 5.4
      }
    }
  ]
}
```

## Quality Checklist

Before uploading, verify:

- [ ] All required layers present (PAVEMENT, ROAD, KERB, TREE)
- [ ] Layer names match specification (case-insensitive)
- [ ] Kerb height specified (attribute or text label)
- [ ] Tree locations marked as points
- [ ] File size < 50MB
- [ ] Coordinate system documented
- [ ] All measurements in metric units

## Confidence Scoring

The system will assign confidence scores to extracted data:

- **90-100%** - High confidence (clear layers, good attributes)
- **70-89%** - Medium confidence (layers found, calculated values)
- **50-69%** - Low confidence (inferred from text/geometry)
- **<50%** - Manual review required

## What Happens if Extraction Fails?

1. **Partial Extraction:** System extracts what it can, flags missing data
2. **Manual Entry Form:** You'll be prompted to enter missing measurements
3. **File Review:** System provides feedback on what's missing
4. **Re-upload Option:** Fix file and re-upload

## Common Issues and Solutions

### Issue: "No pavement width found"
**Solution:** 
- Ensure layer named "PAVEMENT" or "FOOTWAY" exists
- Check layer contains polylines/polygons
- Add WIDTH attribute if possible

### Issue: "Kerb height not detected"
**Solution:**
- Add HEIGHT attribute to KERB layer, OR
- Include text label "KERB 150MM" near kerb line

### Issue: "No trees found"
**Solution:**
- Ensure layer named "TREE" or "VEGETATION" exists
- Trees must be point features or block inserts
- Check layer is not hidden/frozen

### Issue: "Low confidence scores"
**Solution:**
- Add attributes to features (WIDTH, HEIGHT, TYPE, etc.)
- Use standard layer names
- Include dimension text
- Ensure clean geometry (no gaps, overlaps)

## Example Layer Structure

```
Survey.dxf
├── PAVEMENT (Polyline) - WIDTH: 3.5
├── ROAD (Polyline) - WIDTH: 6.5
├── KERB (Polyline) - HEIGHT: 150
├── TREE (Points) - SPECIES, DBH, RPA
├── UTILITY (Points) - TYPE
├── BUILDING (Polygon)
├── BOUNDARY (Polyline)
└── TEXT (Dimensions and labels)
```

## Support

If you encounter extraction issues:
1. Review this specification
2. Check the error messages provided by the system
3. Use the manual entry form for missing data
4. Contact support with your file for assistance

## Version History

- **v1.0** (2024-10-24) - Initial specification
  - DXF and GeoJSON support
  - Standard layer naming conventions
  - Confidence scoring system
