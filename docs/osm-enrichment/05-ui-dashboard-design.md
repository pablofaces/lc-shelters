# UI Dashboard Design - Site Intelligence Display

**Document:** 05-ui-dashboard-design.md  
**Status:** Design Complete  
**Last Updated:** 2025-10-31

---

## 🎯 Dashboard Overview

The **Site Intelligence Dashboard** presents comprehensive location intelligence data from OSM, TomTom traffic, and passenger statistics in an intuitive, action-oriented interface.

**Key Principles:**
- **Hero Metrics First** - Critical KPIs immediately visible
- **Three-Column Layout** - Audience, Context, Intelligence
- **Progressive Disclosure** - Details on demand
- **Actionable Insights** - Clear next steps and recommendations

---

## 📐 Layout Structure

### Page Hierarchy

```
ProjectDetail.tsx (existing)
└── SiteIntelligenceCard (NEW)
    ├── HeroMetrics
    ├── ThreeColumnLayout
    │   ├── AudienceTrafficPanel
    │   ├── LocationContextPanel
    │   └── IntelligenceScoringPanel
    └── EnrichmentStatus
```

---

## 🎨 Component Specifications

### 1. Site Intelligence Card (Main Container)

**File:** `src/components/project/SiteIntelligenceCard.tsx`

**Integration Point:** Insert into `ProjectDetail.tsx` after project header

```typescript
import { Card } from '@/components/ui/card';
import { HeroMetrics } from './intelligence/HeroMetrics';
import { AudienceTrafficPanel } from './intelligence/AudienceTrafficPanel';
import { LocationContextPanel } from './intelligence/LocationContextPanel';
import { IntelligenceScoringPanel } from './intelligence/IntelligenceScoringPanel';
import { EnrichmentStatus } from './intelligence/EnrichmentStatus';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/infra/supabase/client';

interface SiteIntelligenceCardProps {
  projectId: string;
  siteId: string;
}

export function SiteIntelligenceCard({ projectId, siteId }: SiteIntelligenceCardProps) {
  // Fetch intelligence data
  const { data: intelligence, isLoading } = useQuery({
    queryKey: ['site-intelligence', siteId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('site_intelligence_summary')
        .select('*')
        .eq('site_id', siteId)
        .single();
      
      if (error) throw error;
      return data;
    }
  });

  if (isLoading) {
    return <Card className="p-6"><LoadingSpinner /></Card>;
  }

  if (!intelligence) {
    return <EnrichmentStatus siteId={siteId} onEnrich={() => {/* trigger enrichment */}} />;
  }

  return (
    <Card className="p-6 space-y-6">
      {/* Hero Metrics */}
      <HeroMetrics intelligence={intelligence} />

      {/* Three Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <AudienceTrafficPanel 
          siteId={siteId}
          passengerData={intelligence.annual_bus_passengers}
          trafficData={intelligence.average_daily_traffic}
        />
        
        <LocationContextPanel 
          siteId={siteId}
          coordinates={{ lat: intelligence.latitude, lng: intelligence.longitude }}
          poiCounts={intelligence.poi_counts_250m}
          zoneType={intelligence.zone_type}
        />
        
        <IntelligenceScoringPanel 
          scores={{
            walkability: intelligence.walkability_score,
            commercialIntensity: intelligence.commercial_intensity,
            tourismScore: intelligence.tourism_score,
            transitConnectivity: intelligence.transit_connectivity,
            visibilityScore: intelligence.visibility_score
          }}
          premiumTier={intelligence.premium_tier}
          audiencePrimary={intelligence.audience_primary}
          targetingTags={intelligence.targeting_tags}
        />
      </div>

      {/* Data Freshness Indicator */}
      <div className="text-xs text-muted-foreground text-right">
        Last updated: {new Date(intelligence.intelligence_updated_at).toLocaleString()}
        <Button 
          variant="ghost" 
          size="sm" 
          className="ml-2"
          onClick={() => {/* trigger refresh */}}
        >
          Refresh Data
        </Button>
      </div>
    </Card>
  );
}
```

---

### 2. Hero Metrics Component

**File:** `src/components/project/intelligence/HeroMetrics.tsx`

**Visual Design:**
```
┌─────────────────────────────────────────────────────┐
│  SITE: Spinola Bay Bus Stop (Northbound)            │
│  ID: BS_SJN_001  |  Locality: St. Julian's          │
├─────────────────────────────────────────────────────┤
│                                                      │
│  DAILY PASSENGERS: 2,847        PREMIUM TIER: ★★★★★ │
│  DAILY VEHICLES: 18,400         AUDIENCE: Tourist   │
│  VISIBILITY SCORE: 92/100       ZONE: Entertainment  │
│                                                      │
└─────────────────────────────────────────────────────┘
```

```typescript
import { Badge } from '@/components/ui/badge';
import { Star, Users, Car, Eye, MapPin, Building } from 'lucide-react';

interface HeroMetricsProps {
  intelligence: any; // Full intelligence data
}

export function HeroMetrics({ intelligence }: HeroMetricsProps) {
  const tierStars = '★'.repeat(intelligence.premium_tier) + 
                    '☆'.repeat(5 - intelligence.premium_tier);

  return (
    <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-6 rounded-lg border border-blue-200">
      {/* Site Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">
            {intelligence.site_name}
          </h2>
          <p className="text-sm text-gray-600">
            {intelligence.site_code} | {intelligence.locality}
          </p>
        </div>
        <Badge variant={getTierVariant(intelligence.premium_tier)} className="text-lg px-4 py-2">
          Tier {intelligence.premium_tier}
        </Badge>
      </div>

      {/* Key Metrics Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {/* Daily Passengers */}
        <MetricCard
          icon={<Users className="h-5 w-5 text-blue-600" />}
          label="Daily Passengers"
          value={intelligence.annual_bus_passengers 
            ? Math.round(intelligence.annual_bus_passengers / 365).toLocaleString()
            : 'N/A'
          }
          trend="+12%"
        />

        {/* Daily Vehicles */}
        <MetricCard
          icon={<Car className="h-5 w-5 text-green-600" />}
          label="Daily Vehicles"
          value={intelligence.average_daily_traffic?.toLocaleString() || 'N/A'}
          trend="+8%"
        />

        {/* Visibility Score */}
        <MetricCard
          icon={<Eye className="h-5 w-5 text-purple-600" />}
          label="Visibility Score"
          value={`${intelligence.visibility_score}/100`}
          badge={getScoreBadge(intelligence.visibility_score)}
        />

        {/* Premium Tier */}
        <MetricCard
          icon={<Star className="h-5 w-5 text-yellow-600" />}
          label="Premium Tier"
          value={tierStars}
          className="text-yellow-500"
        />

        {/* Audience Type */}
        <MetricCard
          icon={<Users className="h-5 w-5 text-indigo-600" />}
          label="Primary Audience"
          value={intelligence.audience_primary || 'Unknown'}
          badge={`${Math.round((intelligence.audience_primary_confidence || 0) * 100)}% confidence`}
        />

        {/* Zone Classification */}
        <MetricCard
          icon={<Building className="h-5 w-5 text-orange-600" />}
          label="Zone Type"
          value={intelligence.zone_type || 'Unknown'}
        />
      </div>
    </div>
  );
}

function MetricCard({ icon, label, value, trend, badge, className = '' }: any) {
  return (
    <div className="bg-white p-4 rounded-lg border border-gray-200">
      <div className="flex items-center gap-2 mb-2">
        {icon}
        <span className="text-xs font-medium text-gray-600 uppercase">{label}</span>
      </div>
      <div className={`text-2xl font-bold text-gray-900 ${className}`}>
        {value}
      </div>
      {trend && (
        <div className="text-xs text-green-600 mt-1">
          {trend} vs last quarter
        </div>
      )}
      {badge && (
        <Badge variant="outline" className="mt-2 text-xs">
          {badge}
        </Badge>
      )}
    </div>
  );
}
```

---

### 3. Audience & Traffic Panel

**File:** `src/components/project/intelligence/AudienceTrafficPanel.tsx`

```typescript
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { Users, TrendingUp, Clock } from 'lucide-react';

export function AudienceTrafficPanel({ siteId, passengerData, trafficData }: any) {
  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
        <Users className="h-5 w-5 text-blue-600" />
        Audience & Traffic
      </h3>

      {/* Passenger Flow */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Passenger Flow</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Daily Boardings</span>
              <span className="text-lg font-bold">1,423</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Daily Alightings</span>
              <span className="text-lg font-bold">1,424</span>
            </div>
            
            {/* Hourly Breakdown Chart */}
            <div className="h-32 mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={mockHourlyData}>
                  <XAxis dataKey="hour" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Line 
                    type="monotone" 
                    dataKey="passengers" 
                    stroke="#3b82f6" 
                    strokeWidth={2}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>

            <div className="text-xs text-gray-500 mt-2">
              Peak: 18:00-19:00 (287 passengers)
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Vehicle Traffic */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Vehicle Traffic</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Daily Count</span>
              <span className="text-lg font-bold">
                {trafficData?.toLocaleString() || 'N/A'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Avg Speed</span>
              <span className="text-lg font-bold">42 km/h</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Congestion</span>
              <Badge variant="warning">Medium</Badge>
            </div>

            {/* Traffic Heatmap */}
            <div className="grid grid-cols-7 gap-1 mt-4">
              {mockWeeklyPattern.map((day, idx) => (
                <div key={idx} className="text-center">
                  <div 
                    className="h-8 rounded" 
                    style={{ backgroundColor: getHeatmapColor(day.intensity) }}
                    title={`${day.day}: ${day.traffic}`}
                  />
                  <span className="text-xs text-gray-500 mt-1">{day.day[0]}</span>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Dwell Time */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm flex items-center gap-2">
            <Clock className="h-4 w-4" />
            Dwell Time Estimate
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center">
            <div className="text-3xl font-bold text-blue-600">3 min</div>
            <p className="text-xs text-gray-500 mt-1">Average wait time</p>
            <Badge variant="success" className="mt-2">High Engagement</Badge>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
```

---

### 4. Location Context Panel

**File:** `src/components/project/intelligence/LocationContextPanel.tsx`

```typescript
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { MapPin, Navigation, Store } from 'lucide-react';
import { useState } from 'react';

export function LocationContextPanel({ siteId, coordinates, poiCounts, zoneType }: any) {
  const [selectedRadius, setSelectedRadius] = useState('250m');

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
        <MapPin className="h-5 w-5 text-green-600" />
        Location Context
      </h3>

      {/* Map Preview */}
      <Card>
        <CardContent className="p-0">
          <div className="h-48 bg-gray-200 rounded-t-lg relative overflow-hidden">
            {/* Embed interactive map here */}
            <div className="absolute inset-0 flex items-center justify-center">
              <MapPin className="h-12 w-12 text-red-500" />
            </div>
            {/* Radius circles overlay */}
            <div className="absolute bottom-2 left-2 bg-white px-2 py-1 rounded text-xs">
              {coordinates.lat.toFixed(4)}, {coordinates.lng.toFixed(4)}
            </div>
          </div>
          <div className="p-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-600">Distance to Coast</span>
              <span className="font-semibold">120m</span>
            </div>
            <a 
              href={`https://www.google.com/maps?q=${coordinates.lat},${coordinates.lng}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 text-xs mt-2 inline-flex items-center gap-1"
            >
              View on Google Maps <Navigation className="h-3 w-3" />
            </a>
          </div>
        </CardContent>
      </Card>

      {/* POI Analysis */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm flex items-center justify-between">
            <span className="flex items-center gap-2">
              <Store className="h-4 w-4" />
              Points of Interest
            </span>
            <select 
              value={selectedRadius}
              onChange={(e) => setSelectedRadius(e.target.value)}
              className="text-xs border rounded px-2 py-1"
            >
              <option value="50m">50m</option>
              <option value="100m">100m</option>
              <option value="250m">250m</option>
              <option value="500m">500m</option>
            </select>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <POIRow icon="🏨" label="Hotels" count={poiCounts?.hotels || 0} />
            <POIRow icon="🍽️" label="Restaurants" count={poiCounts?.restaurants || 0} />
            <POIRow icon="🏪" label="Retail" count={poiCounts?.retail || 0} />
            <POIRow icon="🎓" label="Education" count={poiCounts?.schools || 0} />
            <POIRow icon="🎭" label="Entertainment" count={poiCounts?.entertainment || 0} />
            <POIRow icon="🏢" label="Offices" count={poiCounts?.offices || 0} />
          </div>
          <Button variant="outline" size="sm" className="w-full mt-4">
            View Full POI List
          </Button>
        </CardContent>
      </Card>

      {/* Transport Connectivity */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Transport Connectivity</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-600">Routes Serving</span>
              <Badge>12, 13, 202, 212, X2</Badge>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Nearby Stops</span>
              <span className="font-semibold">4 within 250m</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Ferry Terminal</span>
              <span className="font-semibold">800m (Sliema)</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function POIRow({ icon, label, count }: any) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="flex items-center gap-2">
        <span className="text-lg">{icon}</span>
        <span className="text-gray-700">{label}</span>
      </span>
      <span className="font-semibold text-gray-900">{count}</span>
    </div>
  );
}
```

---

### 5. Intelligence & Scoring Panel

**File:** `src/components/project/intelligence/IntelligenceScoringPanel.tsx`

```typescript
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Target, TrendingUp, Tag } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

export function IntelligenceScoringPanel({ scores, premiumTier, audiencePrimary, targetingTags }: any) {
  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
        <Target className="h-5 w-5 text-purple-600" />
        Intelligence & Scoring
      </h3>

      {/* Audience Profile */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Audience Profile</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs text-gray-600">Primary</span>
                <Badge variant="primary">{audiencePrimary || 'Unknown'}</Badge>
              </div>
              <div className="text-xs text-gray-500">
                Demographics: International, 25-45, High income
              </div>
            </div>
            <div className="text-xs text-gray-500">
              Languages: English, Italian, German
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Site Scores */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Site Scores</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <ScoreGauge label="Visibility" score={scores.visibilityScore} color="purple" />
            <ScoreGauge label="Walkability" score={scores.walkability} color="green" />
            <ScoreGauge label="Commercial" score={scores.commercialIntensity} color="blue" />
            <ScoreGauge label="Tourism" score={scores.tourismScore} color="yellow" />
            <ScoreGauge label="Transit" score={scores.transitConnectivity} color="red" />
          </div>
        </CardContent>
      </Card>

      {/* Zone Classification */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Zone Classification</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-600">Type</span>
              <span className="font-semibold">Entertainment District</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Sub-type</span>
              <span className="font-semibold">Coastal Tourism</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Catchment</span>
              <span className="font-semibold">High-density commercial</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Campaign Suitability */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm flex items-center gap-2">
            <Tag className="h-4 w-4" />
            Campaign Suitability
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {targetingTags?.map((tag: string, idx: number) => (
              <Badge key={idx} variant="outline" className="text-xs">
                #{tag}
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function ScoreGauge({ label, score, color }: any) {
  const colorMap: any = {
    purple: 'bg-purple-500',
    green: 'bg-green-500',
    blue: 'bg-blue-500',
    yellow: 'bg-yellow-500',
    red: 'bg-red-500'
  };

  return (
    <div>
      <div className="flex items-center justify-between text-xs mb-1">
        <span className="text-gray-600">{label}</span>
        <span className="font-semibold">{score}/100</span>
      </div>
      <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
        <div 
          className={`h-full ${colorMap[color]} transition-all duration-500`}
          style={{ width: `${score}%` }}
        />
      </div>
    </div>
  );
}
```

---

## 📊 Additional UI Components

### 6. Enrichment Status Banner

**File:** `src/components/project/intelligence/EnrichmentStatus.tsx`

Shows when site hasn't been enriched yet.

```typescript
export function EnrichmentStatus({ siteId, onEnrich }: any) {
  return (
    <Card className="p-6 border-dashed border-2 border-gray-300">
      <div className="text-center space-y-4">
        <div className="mx-auto h-16 w-16 rounded-full bg-blue-100 flex items-center justify-center">
          <MapPin className="h-8 w-8 text-blue-600" />
        </div>
        <div>
          <h3 className="text-lg font-semibold text-gray-900">
            Site Intelligence Not Available
          </h3>
          <p className="text-sm text-gray-600 mt-1">
            This site hasn't been enriched with OpenStreetMap contextual data yet.
          </p>
        </div>
        <Button onClick={onEnrich} className="mt-4">
          Enrich Site Data
        </Button>
      </div>
    </Card>
  );
}
```

---

## ✅ UI Implementation Checklist

- [x] Site Intelligence Card layout
- [x] Hero Metrics component
- [x] Audience & Traffic Panel
- [x] Location Context Panel
- [x] Intelligence & Scoring Panel
- [x] Enrichment Status Banner
- [ ] Interactive POI map (MapboxGL or Leaflet)
- [ ] Comparison tool (side-by-side sites)
- [ ] Export functionality (PDF reports)
- [ ] Mobile responsive design
- [ ] Loading states & skeletons
- [ ] Error boundaries

---

**Next Document:** [06-admin-api-management.md](./06-admin-api-management.md) - Admin interface for API key management and configuration
