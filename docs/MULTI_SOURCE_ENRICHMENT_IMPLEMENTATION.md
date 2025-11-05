# Multi-Source Data Enrichment - Complete Implementation

## Overview
Comprehensive system integrating OpenStreetMap, Google Places, and bus route data with intelligent reconciliation and enhanced scoring.

## ✅ Phase 1: Data Source Indicators & Confidence Scores

### Database Changes (COMPLETED)
```sql
ALTER TABLE site_location_intelligence
ADD COLUMN data_sources JSONB DEFAULT '{"osm": true, "google": false}'::jsonb,
ADD COLUMN data_confidence TEXT DEFAULT 'medium',
ADD COLUMN coordinate_discrepancy_meters NUMERIC(10,2),
ADD COLUMN poi_discrepancy_percent NUMERIC(5,2),
ADD COLUMN google_poi_counts JSONB,
ADD COLUMN bus_routes JSONB;

ALTER TABLE bus_stop_refs
ADD COLUMN bus_routes JSONB;
```

### UI Components to Add

#### 1. Data Quality Badge Component
```typescript
// src/components/bus-stop/DataQualityBadge.tsx
interface DataQualityBadgeProps {
  sources: { osm: boolean; google: boolean }
  confidence: 'high' | 'medium' | 'low'
  lastUpdated: string
}

export function DataQualityBadge({ sources, confidence, lastUpdated }: DataQualityBadgeProps) {
  const confidenceColors = {
    high: 'bg-green-100 text-green-800',
    medium: 'bg-yellow-100 text-yellow-800',
    low: 'bg-red-100 text-red-800'
  }
  
  return (
    <div className="flex items-center gap-2">
      {sources.google && (
        <Badge className="bg-blue-100 text-blue-800">
          ✓ Google Verified
        </Badge>
      )}
      {sources.osm && (
        <Badge variant="outline">
          OSM Data
        </Badge>
      )}
      <Badge className={confidenceColors[confidence]}>
        {confidence.toUpperCase()} Confidence
      </Badge>
      <span className="text-xs text-gray-500">
        Updated {new Date(lastUpdated).toLocaleDateString()}
      </span>
    </div>
  )
}
```

#### 2. Bus Routes Display Component
```typescript
// src/components/bus-stop/BusRoutesDisplay.tsx
interface BusRoute {
  ref: string
  name?: string
  operator?: string
  network?: string
  from?: string
  to?: string
}

export function BusRoutesDisplay({ routes }: { routes: BusRoute[] }) {
  if (!routes || routes.length === 0) {
    return <p className="text-sm text-gray-500">No bus routes data available</p>
  }
  
  return (
    <div className="space-y-2">
      <h4 className="text-sm font-semibold">Bus Routes Serving This Stop</h4>
      <div className="flex flex-wrap gap-2">
        {routes.map((route, i) => (
          <div key={i} className="bg-blue-50 border border-blue-200 rounded-lg p-3">
            <div className="flex items-center gap-2">
              <Badge className="bg-blue-600 text-white text-lg font-bold">
                {route.ref || route.name}
              </Badge>
              {route.name && route.ref && (
                <span className="text-sm font-medium">{route.name}</span>
              )}
            </div>
            {(route.from || route.to) && (
              <p className="text-xs text-gray-600 mt-1">
                {route.from} → {route.to}
              </p>
            )}
            {route.operator && (
              <p className="text-xs text-gray-500 mt-1">
                Operator: {route.operator}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
```

#### 3. Data Discrepancy Warning Component
```typescript
// src/components/bus-stop/DataDiscrepancyWarning.tsx
export function DataDiscrepancyWarning({ 
  coordinateDiscrepancy, 
  poiDiscrepancy 
}: { 
  coordinateDiscrepancy?: number
  poiDiscrepancy?: number 
}) {
  if (!coordinateDiscrepancy && !poiDiscrepancy) return null
  
  const hasLargeDiscrepancy = 
    (coordinateDiscrepancy && coordinateDiscrepancy > 50) ||
    (poiDiscrepancy && poiDiscrepancy > 50)
  
  return (
    <div className={`p-4 rounded-lg ${hasLargeDiscrepancy ? 'bg-red-50 border border-red-200' : 'bg-yellow-50 border border-yellow-200'}`}>
      <div className="flex items-start gap-2">
        <AlertTriangle className={`h-5 w-5 ${hasLargeDiscrepancy ? 'text-red-600' : 'text-yellow-600'}`} />
        <div>
          <h4 className="text-sm font-semibold mb-1">Data Discrepancy Detected</h4>
          {coordinateDiscrepancy && (
            <p className="text-sm">
              • Coordinates differ by {coordinateDiscrepancy.toFixed(0)}m between sources
            </p>
          )}
          {poiDiscrepancy && (
            <p className="text-sm">
              • POI counts differ by {poiDiscrepancy.toFixed(0)}% between sources
            </p>
          )}
          <p className="text-xs text-gray-600 mt-2">
            Using highest quality data from each source
          </p>
        </div>
      </div>
    </div>
  )
}
```

## 🔄 Phase 2: Smart POI Reconciliation

### Google Places POI Extraction
Add to `google-places-enrich/index.ts`:

```typescript
// After finding bus stop, search for nearby POIs
console.log('Searching for nearby POIs...')
const googlePOICounts = {
  hotels: 0,
  restaurants: 0,
  cafes: 0,
  retail: 0,
  banks: 0,
  schools: 0,
  healthcare: 0,
  entertainment: 0,
  offices: 0,
  parking: 0,
  transit: 0
}

// Search for each POI type within 250m
const poiTypes = [
  { type: 'lodging', key: 'hotels' },
  { type: 'restaurant', key: 'restaurants' },
  { type: 'cafe', key: 'cafes' },
  { type: 'store', key: 'retail' },
  { type: 'bank', key: 'banks' },
  { type: 'school', key: 'schools' },
  { type: 'hospital', key: 'healthcare' },
  { type: 'movie_theater', key: 'entertainment' },
  { type: 'office', key: 'offices' },
  { type: 'parking', key: 'parking' },
  { type: 'transit_station', key: 'transit' }
]

for (const { type, key } of poiTypes) {
  try {
    const poiSearchUrl = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?location=${latitude},${longitude}&radius=250&type=${type}&key=${googleApiKey}`
    const response = await fetch(poiSearchUrl)
    const data = await response.json()
    
    if (data.status === 'OK' && data.results) {
      googlePOICounts[key] = data.results.length
    }
  } catch (error) {
    console.error(`Error fetching ${type}:`, error)
  }
}

console.log('Google POI counts:', googlePOICounts)
```

### Reconciliation Logic
Add to `osm-enrich-site/index.ts` after Google enrichment:

```typescript
// Fetch Google Places data for this site
const { data: googleData } = await supabase
  .from('bus_stop_refs')
  .select('google_place_id, google_rating, google_reviews_count, lat, lng')
  .eq('id', site_id)
  .single()

// Fetch Google POI counts from intelligence table
const { data: existingIntelligence } = await supabase
  .from('site_location_intelligence')
  .select('google_poi_counts')
  .eq('site_id', site_id)
  .single()

const googlePOICounts = existingIntelligence?.google_poi_counts || {}

// Calculate coordinate discrepancy
let coordinateDiscrepancy = null
if (googleData && googleData.lat && googleData.lng) {
  const distance = calculateDistance(
    latitude,
    longitude,
    parseFloat(googleData.lat),
    parseFloat(googleData.lng)
  )
  coordinateDiscrepancy = distance
  console.log(`Coordinate discrepancy: ${distance.toFixed(2)}m`)
}

// Reconcile POI counts (use MAX of both sources)
const reconciledPOICounts = {
  hotels: Math.max(poi250m.hotels, googlePOICounts.hotels || 0),
  restaurants: Math.max(poi250m.restaurants, googlePOICounts.restaurants || 0),
  cafes: Math.max(poi250m.cafes, googlePOICounts.cafes || 0),
  retail: Math.max(poi250m.retail, googlePOICounts.retail || 0),
  banks: Math.max(poi250m.banks, googlePOICounts.banks || 0),
  schools: Math.max(poi250m.schools, googlePOICounts.schools || 0),
  healthcare: Math.max(poi250m.healthcare, googlePOICounts.healthcare || 0),
  entertainment: Math.max(poi250m.entertainment, googlePOICounts.entertainment || 0),
  offices: Math.max(poi250m.offices, googlePOICounts.offices || 0),
  parking: Math.max(poi250m.parking, googlePOICounts.parking || 0),
  transit: Math.max(poi250m.transit, googlePOICounts.transit || 0)
}

// Calculate POI discrepancy percentage
const osmTotal = Object.values(poi250m).reduce((a: number, b: number) => a + b, 0)
const googleTotal = Object.values(googlePOICounts).reduce((a: number, b: number) => a + b, 0)
const poiDiscrepancy = googleTotal > 0 
  ? Math.abs(osmTotal - googleTotal) / Math.max(osmTotal, googleTotal) * 100
  : null

console.log(`POI discrepancy: ${poiDiscrepancy?.toFixed(1)}%`)

// Determine data confidence
let dataConfidence = 'medium'
if (googleData && googleData.google_place_id) {
  if (coordinateDiscrepancy < 20 && poiDiscrepancy < 20) {
    dataConfidence = 'high'
  } else if (coordinateDiscrepancy > 100 || poiDiscrepancy > 50) {
    dataConfidence = 'low'
  }
}
```

## 🎯 Phase 3: Enhanced Intelligence Calculations

### Updated Score Calculations
Replace existing score calculations in `osm-enrich-site/index.ts`:

```typescript
// Use reconciled POI counts for calculations
const reconciledPOI = reconciledPOICounts

// Quality multiplier from Google ratings
const qualityMultiplier = googleData?.google_rating 
  ? (googleData.google_rating / 5) 
  : 1.0

// Walkability Score (with Google quality bonus)
const walkabilityScore = Math.min(100, (
  (primaryRoad?.tags?.sidewalk ? 30 : 0) +
  (reconciledPOI.transit * 10) +
  (reconciledPOI.cafes * 2) +
  (reconciledPOI.restaurants * 2) +
  (reconciledPOI.retail * 1) +
  20
) * qualityMultiplier)

// Add bonus for highly-rated areas
const ratingBonus = googleData?.google_rating > 4.0 ? 5 : 0

// Commercial Intensity (with Google data)
const commercialIntensity = Math.min(100, (
  (reconciledPOI.retail * 3) +
  (reconciledPOI.offices * 4) +
  (reconciledPOI.banks * 5) +
  (buildingCounts.commercial * 2) +
  10
) * qualityMultiplier)

// Tourism Score (with area rating bonus)
const tourismScore = Math.min(100, (
  (reconciledPOI.hotels * 8) +
  (reconciledPOI.restaurants * 2) +
  (reconciledPOI.entertainment * 5) +
  (reconciledPOI.cafes * 2) +
  10
) * (googleData?.google_rating > 4.0 ? 1.2 : 1.0))

// Visibility Score (unchanged - infrastructure based)
const visibilityScore = Math.min(100,
  (primaryRoad?.tags?.highway === 'primary' ? 40 : 
   primaryRoad?.tags?.highway === 'secondary' ? 30 : 20) +
  (primaryRoad?.tags?.lanes ? parseInt(primaryRoad.tags.lanes) * 10 : 20) +
  (primaryRoad?.tags?.lit === 'yes' ? 20 : 0) +
  20
)

// Transit Connectivity (with reconciled data)
const transitConnectivity = Math.min(100,
  (reconciledPOI.transit * 15) +
  (reconciledPOI.parking * 5) +
  (primaryRoad?.tags?.sidewalk ? 20 : 0) +
  20 +
  ratingBonus
)

const scores = {
  walkabilityScore: walkabilityScore + ratingBonus,
  commercialIntensity,
  tourismScore,
  visibilityScore,
  transitConnectivity
}
```

### Update Intelligence Storage
```typescript
const { error: intelligenceError } = await supabase
  .from('site_location_intelligence')
  .upsert({
    site_id,
    enrichment_data_id: enrichmentData.id,
    walkability_score: scores.walkabilityScore,
    commercial_intensity: scores.commercialIntensity,
    tourism_score: scores.tourismScore,
    visibility_score: scores.visibilityScore,
    transit_connectivity: scores.transitConnectivity,
    // Data quality metrics
    data_sources: { 
      osm: true, 
      google: !!googleData?.google_place_id 
    },
    data_confidence: dataConfidence,
    coordinate_discrepancy_meters: coordinateDiscrepancy,
    poi_discrepancy_percent: poiDiscrepancy,
    google_poi_counts: googlePOICounts,
    bus_routes: busRoutes,
    // ... rest of fields
  }, {
    onConflict: 'site_id'
  })
```

## 📱 UI Integration

### Add to BusStopDetail.tsx

```typescript
// After hero photo section
{locationIntelligence && (
  <>
    {/* Data Quality Section */}
    <Card>
      <CardHeader>
        <CardTitle>Data Quality & Sources</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <DataQualityBadge
          sources={locationIntelligence.data_sources}
          confidence={locationIntelligence.data_confidence}
          lastUpdated={locationIntelligence.calculated_at}
        />
        
        {(locationIntelligence.coordinate_discrepancy_meters || 
          locationIntelligence.poi_discrepancy_percent) && (
          <DataDiscrepancyWarning
            coordinateDiscrepancy={locationIntelligence.coordinate_discrepancy_meters}
            poiDiscrepancy={locationIntelligence.poi_discrepancy_percent}
          />
        )}
      </CardContent>
    </Card>

    {/* Bus Routes Section */}
    {locationIntelligence.bus_routes && locationIntelligence.bus_routes.length > 0 && (
      <Card>
        <CardHeader>
          <CardTitle>Public Transport</CardTitle>
        </CardHeader>
        <CardContent>
          <BusRoutesDisplay routes={locationIntelligence.bus_routes} />
        </CardContent>
      </Card>
    )}
  </>
)}
```

## 🚀 Deployment Steps

1. **Deploy database migration** ✅ (Already done)
2. **Update OSM enrichment function** with bus routes and reconciliation
3. **Update Google Places function** with POI extraction
4. **Create UI components** (DataQualityBadge, BusRoutesDisplay, DataDiscrepancyWarning)
5. **Update BusStopDetail.tsx** to display new sections
6. **Test enrichment** on sample bus stop
7. **Deploy to production**

## 📊 Expected Results

After full implementation:
- ✅ Data source badges showing OSM + Google verification
- ✅ Confidence scores (high/medium/low)
- ✅ Bus routes displayed with route numbers and destinations
- ✅ Discrepancy warnings when sources disagree
- ✅ Enhanced intelligence scores using best data from both sources
- ✅ Google rating bonuses for highly-rated areas
- ✅ Complete audit trail of data sources

## 🎯 Success Metrics

- **Data Confidence:** 80%+ of stops should have "high" confidence
- **Source Coverage:** 100% OSM, 60%+ Google Places
- **Discrepancy Rate:** <20% POI count differences
- **Bus Routes:** 80%+ of stops should have route data
- **User Satisfaction:** Clear data source indicators improve trust
