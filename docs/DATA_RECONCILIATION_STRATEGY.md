# Data Reconciliation Strategy

## Overview
We collect location data from multiple sources (OpenStreetMap, Google Places). This document outlines how we reconcile conflicting information and prioritize data sources.

## Data Sources

### 1. OpenStreetMap (OSM)
**Strengths:**
- Free, unlimited API
- Excellent infrastructure data (roads, buildings)
- Good POI coverage in most areas
- Community-maintained

**Weaknesses:**
- Can be outdated
- Variable quality by region
- Less business information

### 2. Google Places
**Strengths:**
- Highly accurate coordinates (GPS surveyed)
- Up-to-date business information
- User ratings and reviews
- Professional photos

**Weaknesses:**
- API costs money
- Rate limited
- May miss small/local POIs
- Focused on businesses

## Reconciliation Rules

### Coordinates (GPS Location)
**Priority: Google Places > Database > OSM**

**Rule:** Always use Google Places coordinates when available
- Google uses professional GPS surveying
- Most accurate for navigation
- Updates database automatically

**Implementation:**
```typescript
if (googlePlacesData.coordinates) {
  coordinates = googlePlacesData.coordinates // HIGHEST PRIORITY
} else if (databaseCoordinates) {
  coordinates = databaseCoordinates
} else {
  coordinates = osmData.coordinates
}
```

### POI Counts
**Priority: MAX(OSM, Google) with validation**

**Rule:** Use the higher count, but flag large discrepancies
- OSM might have more local businesses
- Google might have more chains/verified businesses
- If difference > 50%, flag for review

**Implementation:**
```typescript
const osmRestaurants = 12
const googleRestaurants = 14
const finalCount = Math.max(osmRestaurants, googleRestaurants) // 14

if (Math.abs(osmRestaurants - googleRestaurants) / Math.max(osmRestaurants, googleRestaurants) > 0.5) {
  dataQuality.flag = 'large_discrepancy'
  dataQuality.confidence = 'low'
}
```

### Business Information
**Priority: Google Places > OSM**

**Rule:** Google has more accurate business data
- Ratings: Google only (OSM doesn't have ratings)
- Opening hours: Google > OSM
- Phone numbers: Google > OSM
- Business status (open/closed): Google only

### Infrastructure Data
**Priority: OSM > Google Places**

**Rule:** OSM is better for infrastructure
- Road types: OSM only
- Speed limits: OSM only
- Sidewalks: OSM only
- Building counts: OSM only
- Google Places doesn't provide this data

### Photos
**Priority: Google Places > User Uploads > None**

**Rule:** Show the most recent, highest quality photo
- Google Places photos are professional
- User uploads are fallback
- Show photo source and date

## Intelligence Score Calculations

### Current Implementation (OSM Only)
```typescript
walkabilityScore = 
  (sidewalk ? 30 : 0) +
  (transitStops * 10) +
  (cafes * 2) +
  (restaurants * 2) +
  (retail * 1) +
  20
```

### Enhanced Implementation (Multi-Source)
```typescript
// Use reconciled POI counts
const poiCounts = {
  transit: Math.max(osmData.transit, googleData.transit || 0),
  cafes: Math.max(osmData.cafes, googleData.cafes || 0),
  restaurants: Math.max(osmData.restaurants, googleData.restaurants || 0),
  retail: Math.max(osmData.retail, googleData.retail || 0)
}

// Factor in Google ratings for quality adjustment
const qualityMultiplier = googleData.rating ? (googleData.rating / 5) : 1.0

walkabilityScore = (
  (osmData.sidewalk ? 30 : 0) +
  (poiCounts.transit * 10) +
  (poiCounts.cafes * 2) +
  (poiCounts.restaurants * 2) +
  (poiCounts.retail * 1) +
  20
) * qualityMultiplier

// Add Google-specific bonus
if (googleData.rating && googleData.rating > 4.0) {
  walkabilityScore += 5 // Bonus for highly-rated area
}
```

### Tourism Score Enhancement
```typescript
tourismScore = 
  (poiCounts.hotels * 8) +
  (poiCounts.restaurants * 2) +
  (poiCounts.entertainment * 5) +
  (poiCounts.cafes * 2) +
  10

// Google rating bonus
if (googleData.averageAreaRating > 4.0) {
  tourismScore *= 1.2 // 20% bonus for highly-rated area
}
```

## Data Quality Indicators

### Confidence Scores
```typescript
interface DataQuality {
  overallConfidence: 'high' | 'medium' | 'low'
  sources: {
    osm: boolean
    google: boolean
  }
  discrepancies: {
    coordinates: number // meters difference
    poiCounts: number // percentage difference
  }
  lastUpdated: {
    osm: Date
    google: Date
  }
}
```

### UI Display
```typescript
// Show data source badges
<Badge variant={dataSource === 'google' ? 'success' : 'default'}>
  {dataSource === 'google' ? '✓ Google Verified' : 'OSM Data'}
</Badge>

// Show confidence indicator
<div className="flex items-center gap-2">
  <span>Data Confidence:</span>
  <Badge variant={confidence === 'high' ? 'success' : 'warning'}>
    {confidence.toUpperCase()}
  </Badge>
</div>
```

## Conflict Resolution Examples

### Example 1: Coordinate Difference
```
Database: 35.9095502, 14.5003308
Google:   35.9096013, 14.5009793
Distance: ~60 meters

Resolution: Use Google coordinates (more accurate)
Action: Update database
Confidence: High
```

### Example 2: POI Count Discrepancy
```
OSM Restaurants: 12
Google Restaurants: 8
Difference: 50%

Resolution: Use 12 (higher count)
Action: Flag for manual review
Confidence: Medium
Reason: Large discrepancy suggests data quality issue
```

### Example 3: Missing Google Data
```
OSM: Full data available
Google: Bus stop not found

Resolution: Use OSM data only
Action: No update needed
Confidence: Medium
Note: Google doesn't have all small bus stops
```

## Implementation Priorities

### Phase 1: ✅ COMPLETE
- [x] Fetch data from both sources
- [x] Store in separate columns
- [x] Display Google photo and rating

### Phase 2: 🔄 IN PROGRESS
- [ ] Implement coordinate reconciliation
- [ ] Add data source indicators to UI
- [ ] Show confidence scores

### Phase 3: 📋 PLANNED
- [ ] Merge POI counts intelligently
- [ ] Update intelligence calculations
- [ ] Add discrepancy detection
- [ ] Create data quality dashboard

### Phase 4: 🔮 FUTURE
- [ ] Machine learning for conflict resolution
- [ ] Automated data validation
- [ ] Historical data tracking
- [ ] User-reported corrections

## Best Practices

1. **Always show data source** - Users should know where data comes from
2. **Prefer verified data** - Google's verified data > community data
3. **Use highest quality** - More accurate > more complete
4. **Flag conflicts** - Don't hide discrepancies
5. **Update regularly** - Re-enrich periodically
6. **Log everything** - Track all data changes
7. **User feedback** - Allow users to report issues

## API Usage Optimization

### Cost Management
- Cache Google Places data (30 days)
- Only re-fetch when needed
- Batch enrichments
- Use OSM as primary, Google as validation

### Rate Limiting
- Max 1 Google API call per bus stop per month
- Queue enrichments during off-peak
- Prioritize high-traffic stops
