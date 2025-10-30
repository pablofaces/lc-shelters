# Windsurf Project Brief: Bus Shelter Site Priority Analysis System

## Project Context

We are building an **automated site analysis and priority scoring system** for bus shelter installations across Malta. This system will help guide investment decisions by analyzing traffic patterns and passenger data to identify the most valuable locations for outdoor advertising shelters.

### Business Model
- **What we do:** Install outdoor media shelters (advertising displays) at bus stops
- **Revenue driver:** Advertising impressions from passing vehicle traffic and waiting bus passengers
- **Investment challenge:** 2000+ potential sites need to be ranked for installation priority
- **Update frequency:** Quarterly analysis (every 4 months)
- **Geographic focus:** Malta (small island, dense population, heavy traffic)

### Current Stack
- **Frontend:** React (existing project)
- **Database:** Supabase (PostgreSQL)
- **UI Components:** Shadcn/ui (already installed and configured)
- **State:** You have an existing sites table in Supabase
- **Component Structure:** Sites have individual cards with tabs

## Project Goal

Create a new **"Traffic"** tab within existing site cards that provides:

1. **Automated Priority Scoring System**
   - Combines vehicle traffic data (from TomTom Traffic Stats API)
   - Integrates bus passenger data (monthly breakdowns available)
   - Calculates a 10-tier priority classification (1 = best, 10 = worst)
   - Provides clear investment recommendations

2. **Google Places-Style Traffic Visualization**
   - Familiar red/yellow/green traffic intensity bars
   - Hourly traffic patterns
   - Peak hour identification
   - Weekday vs weekend comparison

3. **Comprehensive Analysis Dashboard**
   - Vehicle traffic metrics (daily counts, road classification, sample sizes)
   - Bus passenger trends (monthly breakdowns, seasonality)
   - Combined scoring with transparent methodology
   - Investment insights and recommendations

## Data Sources

### 1. TomTom Traffic Stats API Data
The system will store historical vehicle traffic data from TomTom:
- **Functional Road Class (FRC):** 0-7 scale (0 = motorway, 7 = minor local road)
- **Average Daily Traffic:** Total vehicle count per day
- **Hourly Breakdown:** 24-hour traffic patterns (JSON format)
- **Peak Hour:** Time and count of highest traffic
- **Weekday/Weekend Split:** Separate averages
- **Sample Size:** Data confidence metric
- **Date Range:** Collection period

### 2. Bus Passenger Data
Available in monthly breakdowns:
- **Annual total passengers** per site
- **Monthly breakdown** (12 months of data)
- Stored in existing sites table (or you decide if separate table is better)

---

## TomTom Traffic Stats API Integration Guide

### API Overview

**Service:** TomTom Traffic Stats API - Area Analysis  
**Purpose:** Get historical traffic data for specific geographic locations  
**Documentation:** https://developer.tomtom.com/traffic-stats/documentation/api/area-analysis

### API Access

1. **Free Trial:** 30-day free trial via MOVE Portal (https://move.tomtom.com)
2. **Pricing:** Usage-based, cost per directional mile
3. **Access Method:** Contact TomTom sales or use trial for initial setup

### API Workflow (Asynchronous)

TomTom Traffic Stats works asynchronously:
1. Submit job (POST request with location and date range)
2. Receive job ID
3. Poll job status
4. Download results when complete (usually minutes, max 24 hours)

### API Endpoints

**Base URL:** `https://api.tomtom.com/traffic/trafficstats/areaanalysis/1`

#### 1. Create Analysis Job

```bash
POST https://api.tomtom.com/traffic/trafficstats/areaanalysis/1?key={API_KEY}
Content-Type: application/json
```

**Request Body Example (for a single site):**
```json
{
  "jobName": "Site_001_Q4_2024",
  "distanceUnit": "KILOMETERS",
  "network": {
    "name": "Bus_Stop_Location",
    "geometry": {
      "type": "MultiPolygon",
      "coordinates": [
        [
          [
            [14.5145, 35.8989],
            [14.5155, 35.8989],
            [14.5155, 35.8999],
            [14.5145, 35.8999],
            [14.5145, 35.8989]
          ]
        ]
      ]
    },
    "timeZoneId": "Europe/Malta",
    "frcs": ["0", "1", "2", "3", "4", "5", "6", "7"],
    "probeSource": "ALL"
  },
  "dateRange": {
    "name": "Q4_2024",
    "from": "2024-10-01",
    "to": "2024-12-31"
  },
  "timeSets": [
    {
      "name": "Hour_00_01",
      "timeGroups": [
        {
          "days": ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"],
          "times": ["0:00-1:00"]
        }
      ]
    },
    {
      "name": "Hour_01_02",
      "timeGroups": [
        {
          "days": ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"],
          "times": ["1:00-2:00"]
        }
      ]
    }
    // ... repeat for all 24 hours
  ]
}
```

**Response:**
```json
{
  "jobId": "12345",
  "responseStatus": "OK",
  "messages": ["Job created. Processing started."]
}
```

#### 2. Check Job Status

```bash
GET https://api.tomtom.com/traffic/trafficstats/status/1/{jobId}?key={API_KEY}
```

**Response (Processing):**
```json
{
  "jobId": "12345",
  "jobState": "CALCULATIONS",
  "responseStatus": "OK"
}
```

**Response (Complete):**
```json
{
  "jobId": "12345",
  "jobState": "DONE",
  "responseStatus": "OK",
  "urls": [
    "https://download.url/result.json",
    "https://download.url/result.geojson",
    "https://download.url/result.zip"
  ]
}
```

**Job States:**
- `NEW` - Waiting for scheduling
- `SCHEDULED` - Scheduled for processing
- `CALCULATIONS` - Processing in progress
- `DONE` - Results ready for download
- `ERROR` - Processing failed
- `REJECTED` - Job rejected (insufficient data, invalid geometry, etc.)

#### 3. Download Results

Download the JSON result file from the provided URL.

**Result Structure (Simplified):**
```json
{
  "jobName": "Site_001_Q4_2024",
  "network": {
    "name": "Bus_Stop_Location",
    "segmentResults": [
      {
        "segmentId": "123456789",
        "speedLimit": 50,
        "functionalRoadClass": 3,
        "streetName": "Main Street",
        "length": 150.5,
        "geometry": [[14.5145, 35.8989], [14.5155, 35.8999]],
        "segmentTimeResults": [
          {
            "dateRangeRef": 0,
            "timeSetRef": 0,
            "harmonicAverageSpeed": 45.2,
            "medianSpeed": 47.0,
            "averageSpeed": 46.5,
            "sampleSize": 1250,
            "averageTravelTime": 12.5,
            "medianTravelTime": 11.8
          }
          // ... one entry per timeSet (24 hours)
        ]
      }
      // ... one entry per road segment in the area
    ]
  }
}
```

### Integration Implementation

#### Step 1: Environment Variables

```env
# .env or .env.local
TOMTOM_API_KEY=your_tomtom_api_key_here
TOMTOM_API_BASE_URL=https://api.tomtom.com/traffic/trafficstats
```

#### Step 2: TomTom Service (Node.js/JavaScript)

```javascript
// lib/tomtom-service.js

const TOMTOM_API_KEY = process.env.TOMTOM_API_KEY;
const BASE_URL = process.env.TOMTOM_API_BASE_URL || 'https://api.tomtom.com/traffic/trafficstats';

/**
 * Create a small bounding box around a point (for bus stop location)
 * @param {number} lat - Latitude
 * @param {number} lng - Longitude
 * @param {number} radiusKm - Radius in kilometers (default 0.05km = 50m)
 * @returns {Array} Polygon coordinates
 */
function createBoundingBox(lat, lng, radiusKm = 0.05) {
  // Approximate degrees per km (rough, sufficient for small areas)
  const latDegPerKm = 1 / 111;
  const lngDegPerKm = 1 / (111 * Math.cos(lat * Math.PI / 180));
  
  const latOffset = radiusKm * latDegPerKm;
  const lngOffset = radiusKm * lngDegPerKm;
  
  // Create a square polygon
  return [
    [
      [lng - lngOffset, lat - latOffset],
      [lng + lngOffset, lat - latOffset],
      [lng + lngOffset, lat + latOffset],
      [lng - lngOffset, lat + latOffset],
      [lng - lngOffset, lat - latOffset] // Close the polygon
    ]
  ];
}

/**
 * Generate time sets for all 24 hours
 * @returns {Array} Array of time set objects
 */
function generateHourlyTimeSets() {
  const timeSets = [];
  for (let hour = 0; hour < 24; hour++) {
    const nextHour = (hour + 1) % 24;
    timeSets.push({
      name: `Hour_${hour.toString().padStart(2, '0')}_${nextHour.toString().padStart(2, '0')}`,
      timeGroups: [
        {
          days: ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"],
          times: [`${hour}:00-${nextHour}:00`]
        }
      ]
    });
  }
  return timeSets;
}

/**
 * Create a TomTom Traffic Stats job for a site
 * @param {Object} site - Site object with id, name, latitude, longitude
 * @param {Object} options - Job options
 * @returns {Promise<string>} Job ID
 */
export async function createTrafficAnalysisJob(site, options = {}) {
  const {
    dateFrom = '2024-10-01',
    dateTo = '2024-12-31',
    dateRangeName = 'Q4_2024',
    radiusKm = 0.05
  } = options;

  const geometry = {
    type: "MultiPolygon",
    coordinates: [createBoundingBox(site.latitude, site.longitude, radiusKm)]
  };

  const requestBody = {
    jobName: `${site.name}_${dateRangeName}`,
    distanceUnit: "KILOMETERS",
    network: {
      name: site.name,
      geometry: geometry,
      timeZoneId: "Europe/Malta",
      frcs: ["0", "1", "2", "3", "4", "5", "6", "7"],
      probeSource: "ALL"
    },
    dateRange: {
      name: dateRangeName,
      from: dateFrom,
      to: dateTo
    },
    timeSets: generateHourlyTimeSets()
  };

  const response = await fetch(
    `${BASE_URL}/areaanalysis/1?key=${TOMTOM_API_KEY}`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(requestBody)
    }
  );

  if (!response.ok) {
    const error = await response.json();
    throw new Error(`TomTom API Error: ${error.message || response.statusText}`);
  }

  const data = await response.json();
  
  if (data.responseStatus !== 'OK') {
    throw new Error(`Job creation failed: ${data.messages?.join(', ')}`);
  }

  return data.jobId;
}

/**
 * Check the status of a TomTom job
 * @param {string} jobId - Job ID
 * @returns {Promise<Object>} Job status object
 */
export async function checkJobStatus(jobId) {
  const response = await fetch(
    `${BASE_URL}/status/1/${jobId}?key=${TOMTOM_API_KEY}`
  );

  if (!response.ok) {
    throw new Error(`Failed to check job status: ${response.statusText}`);
  }

  const data = await response.json();
  return data;
}

/**
 * Wait for a job to complete (with polling)
 * @param {string} jobId - Job ID
 * @param {Object} options - Polling options
 * @returns {Promise<Object>} Final job status with download URLs
 */
export async function waitForJobCompletion(jobId, options = {}) {
  const {
    maxWaitTime = 30 * 60 * 1000, // 30 minutes
    pollInterval = 30000 // 30 seconds
  } = options;

  const startTime = Date.now();

  while (Date.now() - startTime < maxWaitTime) {
    const status = await checkJobStatus(jobId);

    if (status.jobState === 'DONE') {
      return status;
    }

    if (status.jobState === 'ERROR' || status.jobState === 'REJECTED') {
      throw new Error(`Job failed: ${status.jobState} - ${status.messages?.join(', ')}`);
    }

    // Wait before next poll
    await new Promise(resolve => setTimeout(resolve, pollInterval));
  }

  throw new Error('Job completion timeout');
}

/**
 * Download and parse TomTom results
 * @param {string} url - Result download URL
 * @returns {Promise<Object>} Parsed traffic data
 */
export async function downloadResults(url) {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Failed to download results: ${response.statusText}`);
  }

  const data = await response.json();
  return data;
}

/**
 * Process TomTom results into our database format
 * @param {Object} tomtomResults - Raw TomTom API results
 * @returns {Object} Processed traffic data
 */
export function processTomTomResults(tomtomResults) {
  const segments = tomtomResults.network.segmentResults;

  // Find the main road segment (highest FRC priority, longest, or most central)
  const mainSegment = segments.reduce((best, current) => {
    if (!best) return current;
    // Prefer lower FRC (better roads)
    if (current.functionalRoadClass < best.functionalRoadClass) return current;
    if (current.functionalRoadClass === best.functionalRoadClass) {
      // If same FRC, prefer longer segment
      return current.length > best.length ? current : best;
    }
    return best;
  }, null);

  if (!mainSegment) {
    throw new Error('No road segments found in results');
  }

  // Extract hourly traffic data
  const hourlyTraffic = mainSegment.segmentTimeResults.map((timeResult, index) => {
    const timeSetName = tomtomResults.timeSets[timeResult.timeSetRef].name;
    const hourMatch = timeSetName.match(/Hour_(\d+)_(\d+)/);
    const startHour = hourMatch ? hourMatch[1] : index.toString().padStart(2, '0');
    const endHour = hourMatch ? hourMatch[2] : (index + 1).toString().padStart(2, '0');

    return {
      hour: `${startHour}:00-${endHour}:00`,
      count: timeResult.sampleSize, // Using sample size as traffic count proxy
      averageSpeed: timeResult.averageSpeed,
      medianSpeed: timeResult.medianSpeed,
      travelTime: timeResult.averageTravelTime
    };
  });

  // Calculate peak hour
  const peakHour = hourlyTraffic.reduce((peak, current) => {
    return current.count > peak.count ? current : peak;
  }, hourlyTraffic[0]);

  // Calculate average daily traffic (sum of hourly counts)
  const averageDailyTraffic = hourlyTraffic.reduce((sum, h) => sum + h.count, 0);

  // Estimate weekday vs weekend (if available in timeSets, otherwise use approximation)
  // For now, we'll use the overall average and apply typical patterns
  const weekdayAverage = Math.round(averageDailyTraffic * 1.1); // Weekdays typically 10% higher
  const weekendAverage = Math.round(averageDailyTraffic * 0.9); // Weekends typically 10% lower

  return {
    functionalRoadClass: mainSegment.functionalRoadClass,
    roadClassName: getFRCLabel(mainSegment.functionalRoadClass),
    averageDailyTraffic: averageDailyTraffic,
    weekdayAverage: weekdayAverage,
    weekendAverage: weekendAverage,
    peakHour: {
      time: peakHour.hour,
      count: peakHour.count
    },
    hourlyBreakdown: hourlyTraffic,
    sampleSize: mainSegment.segmentTimeResults.reduce((sum, t) => sum + t.sampleSize, 0),
    speedLimit: mainSegment.speedLimit,
    streetName: mainSegment.streetName,
    segmentLength: mainSegment.length,
    dateRangeFrom: tomtomResults.dateRanges[0].from,
    dateRangeTo: tomtomResults.dateRanges[0].to,
    dataSource: 'tomtom'
  };
}

/**
 * Get human-readable label for FRC
 */
function getFRCLabel(frc) {
  const labels = {
    0: 'Motorway',
    1: 'Major Road - Inter-city',
    2: 'Major Road',
    3: 'Secondary Road',
    4: 'Local Connecting Road',
    5: 'Local Road - Important',
    6: 'Local Road',
    7: 'Local Road - Minor',
    8: 'Other Road'
  };
  return labels[frc] || 'Unknown';
}

/**
 * Complete workflow: Create job, wait, download, and process
 * @param {Object} site - Site object
 * @param {Object} options - Job options
 * @returns {Promise<Object>} Processed traffic data
 */
export async function getTrafficDataForSite(site, options = {}) {
  console.log(`Creating TomTom job for site: ${site.name}`);
  const jobId = await createTrafficAnalysisJob(site, options);
  
  console.log(`Job created: ${jobId}. Waiting for completion...`);
  const completedJob = await waitForJobCompletion(jobId);
  
  console.log(`Job completed. Downloading results...`);
  const jsonUrl = completedJob.urls.find(url => url.endsWith('.json'));
  const rawResults = await downloadResults(jsonUrl);
  
  console.log(`Processing results...`);
  const processedData = processTomTomResults(rawResults);
  
  return {
    jobId,
    ...processedData
  };
}

/**
 * Batch process multiple sites
 * @param {Array} sites - Array of site objects
 * @param {Object} options - Job options
 * @returns {Promise<Array>} Array of results
 */
export async function batchProcessSites(sites, options = {}) {
  const results = [];
  
  for (const site of sites) {
    try {
      const data = await getTrafficDataForSite(site, options);
      results.push({
        siteId: site.id,
        success: true,
        data
      });
    } catch (error) {
      console.error(`Failed to process site ${site.id}:`, error);
      results.push({
        siteId: site.id,
        success: false,
        error: error.message
      });
    }
  }
  
  return results;
}
```

#### Step 3: API Route for TomTom Integration

```javascript
// pages/api/tomtom/analyze-site.js (Next.js)
// or express route if using Express

import { getTrafficDataForSite } from '@/lib/tomtom-service';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { siteId, dateFrom, dateTo, dateRangeName } = req.body;

  try {
    // Fetch site from database
    const { data: site, error: siteError } = await supabase
      .from('sites')
      .select('*')
      .eq('id', siteId)
      .single();

    if (siteError) throw siteError;

    // Get traffic data from TomTom
    const trafficData = await getTrafficDataForSite(site, {
      dateFrom,
      dateTo,
      dateRangeName
    });

    // Save to database (you decide the schema)
    const { data: savedData, error: saveError } = await supabase
      .from('site_traffic_data')
      .insert({
        site_id: siteId,
        functional_road_class: trafficData.functionalRoadClass,
        road_class_name: trafficData.roadClassName,
        average_daily_traffic: trafficData.averageDailyTraffic,
        weekday_average: trafficData.weekdayAverage,
        weekend_average: trafficData.weekendAverage,
        peak_hour_time: trafficData.peakHour.time,
        peak_hour_count: trafficData.peakHour.count,
        hourly_traffic: trafficData.hourlyBreakdown,
        sample_size: trafficData.sampleSize,
        speed_limit: trafficData.speedLimit,
        street_name: trafficData.streetName,
        date_range_from: trafficData.dateRangeFrom,
        date_range_to: trafficData.dateRangeTo,
        tomtom_job_id: trafficData.jobId,
        data_source: 'tomtom'
      })
      .select()
      .single();

    if (saveError) throw saveError;

    return res.status(200).json({
      success: true,
      data: savedData
    });

  } catch (error) {
    console.error('TomTom analysis error:', error);
    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
}
```

#### Step 4: Batch Processing Script

```javascript
// scripts/import-tomtom-data.js
// Run with: node scripts/import-tomtom-data.js

import { createClient } from '@supabase/supabase-js';
import { batchProcessSites } from '../lib/tomtom-service.js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

async function importTrafficData() {
  console.log('Starting TomTom data import...');

  // Fetch all sites (or sites without traffic data)
  const { data: sites, error } = await supabase
    .from('sites')
    .select('*')
    .is('traffic_last_updated', null) // Only sites without traffic data
    .limit(100); // Process in batches of 100

  if (error) {
    console.error('Error fetching sites:', error);
    return;
  }

  console.log(`Found ${sites.length} sites to process`);

  // Process sites
  const results = await batchProcessSites(sites, {
    dateFrom: '2024-10-01',
    dateTo: '2024-12-31',
    dateRangeName: 'Q4_2024'
  });

  // Save results to database
  for (const result of results) {
    if (result.success) {
      await supabase
        .from('site_traffic_data')
        .insert({
          site_id: result.siteId,
          ...result.data
        });

      await supabase
        .from('sites')
        .update({ traffic_last_updated: new Date().toISOString() })
        .eq('id', result.siteId);

      console.log(`✓ Processed site ${result.siteId}`);
    } else {
      console.error(`✗ Failed site ${result.siteId}:`, result.error);
    }
  }

  console.log('Import complete!');
}

importTrafficData().catch(console.error);
```

#### Step 5: React Component for Manual Trigger

```jsx
// components/TomTomDataImport.jsx
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2 } from 'lucide-react';

const TomTomDataImport = ({ siteId, onComplete }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const [dateFrom, setDateFrom] = useState('2024-10-01');
  const [dateTo, setDateTo] = useState('2024-12-31');

  const handleImport = async () => {
    setLoading(true);
    setError(null);
    setSuccess(false);

    try {
      const response = await fetch('/api/tomtom/analyze-site', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          siteId,
          dateFrom,
          dateTo,
          dateRangeName: `${dateFrom}_to_${dateTo}`
        })
      });

      const data = await response.json();

      if (!data.success) {
        throw new Error(data.error);
      }

      setSuccess(true);
      if (onComplete) onComplete(data.data);

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Import TomTom Traffic Data</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="dateFrom">From Date</Label>
            <Input
              id="dateFrom"
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              disabled={loading}
            />
          </div>
          <div>
            <Label htmlFor="dateTo">To Date</Label>
            <Input
              id="dateTo"
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              disabled={loading}
            />
          </div>
        </div>

        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {success && (
          <Alert>
            <AlertDescription>
              Traffic data imported successfully!
            </AlertDescription>
          </Alert>
        )}

        <Button
          onClick={handleImport}
          disabled={loading}
          className="w-full"
        >
          {loading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Processing... (this may take several minutes)
            </>
          ) : (
            'Import Traffic Data'
          )}
        </Button>

        <p className="text-sm text-muted-foreground">
          This will fetch historical traffic data from TomTom for the specified date range.
          The process is asynchronous and may take 5-30 minutes.
        </p>
      </CardContent>
    </Card>
  );
};

export default TomTomDataImport;
```

### Important Notes for TomTom Integration

1. **Rate Limiting:**
   - TomTom has concurrent job limits (typically 5 jobs in CALCULATIONS/SCHEDULED status)
   - Implement queue system for processing 2000 sites
   - Process in batches of 5 sites at a time

2. **Error Handling:**
   - Jobs can be REJECTED if area is too large (max 20,000 km²)
   - Jobs can be REJECTED if insufficient data in that area
   - Always check job state and handle errors gracefully

3. **Cost Management:**
   - Use free trial for initial 2000 sites during trial period
   - After trial, consider processing only high-priority sites quarterly
   - Negotiate bulk pricing with TomTom for ongoing usage

4. **Data Quality:**
   - Sample size indicates data confidence (higher is better)
   - Low sample sizes (<50) may not be reliable
   - Store sample size for transparency in scoring

5. **Geometry Considerations:**
   - Create small bounding boxes around bus stops (50-100m radius)
   - Malta uses EPSG:4326 / WGS84 coordinate system
   - Ensure coordinates are accurate for bus stop locations

---

## Technical Requirements

### Database Design Decision
**You decide:** Should the traffic data and scoring live in:
- **Option A:** Extended fields in existing `sites` table
- **Option B:** Separate `site_traffic_data` and `site_priority_scores` tables (normalized)
- **Option C:** Hybrid approach

**Considerations:**
- We have 2000+ sites
- Data updates quarterly
- Need historical tracking for trend analysis
- Bus passenger data is simpler (annual + 12 months)
- TomTom data is complex (hourly breakdowns, multiple metrics)

**Suggested Schema (feel free to modify):**

```sql
-- Sites table (existing)
-- ALTER TABLE to add bus passenger data
ALTER TABLE sites ADD COLUMN IF NOT EXISTS annual_bus_passengers INTEGER;
ALTER TABLE sites ADD COLUMN IF NOT EXISTS bus_passengers_monthly JSONB; -- {jan: 5000, feb: 4800, ...}
ALTER TABLE sites ADD COLUMN IF NOT EXISTS traffic_last_updated TIMESTAMPTZ;

-- Traffic data table (new)
CREATE TABLE site_traffic_data (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  site_id UUID REFERENCES sites(id) ON DELETE CASCADE,
  
  -- TomTom raw data
  functional_road_class INTEGER,
  road_class_name TEXT,
  average_daily_traffic INTEGER,
  weekday_average INTEGER,
  weekend_average INTEGER,
  peak_hour_time TEXT,
  peak_hour_count INTEGER,
  hourly_traffic JSONB, -- [{hour: "00:00-01:00", count: 145}, ...]
  sample_size INTEGER,
  speed_limit INTEGER,
  street_name TEXT,
  
  -- Metadata
  date_range_from DATE,
  date_range_to DATE,
  tomtom_job_id TEXT,
  data_source TEXT DEFAULT 'tomtom',
  collected_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Priority scores table (new)
CREATE TABLE site_priority_scores (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  site_id UUID REFERENCES sites(id) ON DELETE CASCADE,
  traffic_data_id UUID REFERENCES site_traffic_data(id),
  
  -- Individual scores (0-100 each)
  traffic_volume_score DECIMAL(5,2),
  road_classification_score DECIMAL(5,2),
  peak_strength_score DECIMAL(5,2),
  bus_passenger_score DECIMAL(5,2),
  consistency_score DECIMAL(5,2),
  
  -- Overall composite score (0-100)
  overall_score DECIMAL(5,2),
  
  -- Priority classification (1-10)
  priority_category INTEGER CHECK (priority_category BETWEEN 1 AND 10),
  priority_label TEXT,
  
  -- Calculated metrics
  estimated_daily_impressions INTEGER,
  
  -- Reasoning
  scoring_notes JSONB, -- {strengths: [], weaknesses: [], recommendations: []}
  
  calculated_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_traffic_data_site ON site_traffic_data(site_id);
CREATE INDEX idx_priority_site ON site_priority_scores(site_id);
CREATE INDEX idx_priority_category ON site_priority_scores(priority_category);
CREATE INDEX idx_priority_score ON site_priority_scores(overall_score DESC);
```

### Priority Scoring Algorithm

Create a **10-tier classification system** (1-10, where 1 is best) based on:

**Scoring Components (suggest appropriate weights):**

1. **Vehicle Traffic Volume** (suggest weight: 30-40%)
   - Average daily traffic count
   - Percentile ranking among all sites
   - Thresholds for Malta context (busiest road ~57,000 ADT)
   
2. **Road Classification** (suggest weight: 20-30%)
   - Based on FRC (lower FRC = better visibility)
   - Motorways and major roads score higher
   - FRC scoring: 0=100pts, 1=95pts, 2=85pts, etc.
   
3. **Bus Passenger Volume** (suggest weight: 25-35%)
   - **IMPORTANT:** Since these are bus stops, bus passengers matter!
   - Annual passenger count
   - Monthly consistency
   - Seasonality considerations
   
4. **Peak Traffic Strength** (suggest weight: 10-15%)
   - Concentration of traffic during peak hours
   - Strong commuter patterns preferred
   - High visibility during rush hour
   
5. **Consistency** (suggest weight: 5-10%)
   - Weekday vs weekend traffic stability
   - Bus passenger seasonality
   - Year-round vs seasonal patterns

**You decide:**
- Exact weights for each component
- Whether bus passenger data should be weighted MORE heavily (since these are bus stops)
- How to handle sites with high bus passengers but low vehicle traffic (or vice versa)
- Should there be a "minimum threshold" for any metric?

**Output for each site:**
- Overall score (0-100)
- Priority category (1-10)
- Priority label (e.g., "Tier 1 - Premium Site")
- Color code for UI
- Estimated daily impressions
- Strengths, weaknesses, and recommendations (structured for stakeholder communication)

**10-Tier Classification Example:**
- **Tier 1-2 (90-100 score):** Premium sites - Install immediately, highest ROI
- **Tier 3-4 (70-89 score):** Excellent sites - High priority for next quarter
- **Tier 5-6 (50-69 score):** Good sites - Standard priority, solid investment
- **Tier 7-8 (30-49 score):** Fair sites - Consider if budget allows, lower ROI
- **Tier 9-10 (0-29 score):** Poor sites - Reconsider or monitor for changes

### UI/UX Requirements

#### New "Traffic" Tab in Site Card

Add a new tab to existing site cards using Shadcn tabs component.

**Tab Structure:**
```
[Overview] [Traffic] [Operations] [...]
```

**Traffic Tab Contents:**

**1. Header Section:**
- Priority badge (large, prominent, color-coded)
- Overall score display (big number out of 100)
- One-line summary (e.g., "Excellent location with high commuter traffic")

**2. Google Places-Style "Popular Times" Visualization:**
- Hourly bar chart (24 bars)
- Red/yellow/green color gradient based on traffic intensity
- Interactive tooltips showing exact counts on hover
- Time labels (12 AM, 6 AM, 12 PM, 6 PM)
- Legend: Green (Light), Yellow (Moderate), Orange (Busy), Red (Heavy)
- Toggle between Weekday/Weekend view

**3. Key Metrics Cards (Grid):**
```
[Daily Traffic]    [Road Class]     [Peak Hour]      [Bus Passengers]
  12,450 vehicles   FRC 3 - Major   8-9 AM            125,000 annual
                                    1,847 vehicles
```

**4. Vehicle Traffic Section:**
- Average daily traffic (large number)
- Road classification chip (FRC with description)
- Peak hour timing and count
- Weekday vs Weekend comparison (side-by-side bars)
- Speed limit and street name (smaller text)

**5. Bus Passenger Section:**
- Annual passenger total (large number)
- Monthly trend line chart
- Peak months identification
- Seasonality insights (e.g., "20% higher in summer")
- Average daily passengers calculation

**6. Priority Score Breakdown:**
- Overall score (prominent, with tier badge)
- Component scores as progress bars:
  - Traffic Volume: 85/100 [=============>  ]
  - Road Classification: 75/100 [===========>    ]
  - Bus Passengers: 90/100 [===============>]
  - Peak Strength: 80/100 [============>   ]
  - Consistency: 70/100 [==========>     ]

**7. Insights & Recommendations:**
- ✓ **Strengths** (green section)
  - Bullet list of positive factors
- ⚠ **Considerations** (yellow section)
  - Bullet list of things to note
- 💡 **Recommendations** (blue section)
  - Actionable investment guidance

**8. Data Attribution Footer:**
- TomTom data date range
- Sample size
- Last updated timestamp
- "Refresh Data" button (triggers new TomTom job)

**Component Design with Shadcn:**
- Use `Card` for main container
- Use `Tabs` for tab navigation
- Use `Badge` for priority tier
- Use `Progress` for score bars
- Use `Alert` for insights sections
- Use `Button` for actions
- Use `Tooltip` for interactive elements
- Use `Separator` between sections

#### List View Enhancements

Add filtering and sorting capabilities to help investment team prioritize:

**Filter Panel (collapsible):**
- **Priority Tiers:** Multi-select checkboxes
  - [ ] Premium (1-2)
  - [ ] Excellent (3-4)
  - [ ] Good (5-6)
  - [ ] Fair (7-8)
  - [ ] Poor (9-10)
- **Traffic Thresholds:**
  - Min daily traffic: [slider 0-50k]
  - Min bus passengers: [slider 0-200k]
- **Road Classes:** Multi-select
  - [ ] FRC 0-1 (Major roads)
  - [ ] FRC 2-3 (Secondary roads)
  - [ ] FRC 4-5 (Local roads)
  - [ ] FRC 6-7 (Minor roads)
- **Location:** (if you have regions/districts in Malta)

**Sort Options:**
- Sort by: [Dropdown]
  - Priority Score (High to Low) ← default
  - Daily Traffic (High to Low)
  - Bus Passengers (High to Low)
  - Road Classification (Major to Minor)
  - Site Name (A-Z)

**Summary Statistics (top of page):**
```
[2000 sites total]
[150 Premium (1-2)] [320 Excellent (3-4)] [580 Good (5-6)] [650 Fair (7-8)] [300 Poor (9-10)]
[Click tier to filter]
```

**Bulk Actions:**
- Select multiple sites (checkboxes)
- "Refresh Traffic Data" for selected
- "Export to CSV" for investment planning
- "Mark as Installed" to remove from consideration

### Integration Points

#### TomTom Data Collection Workflow

**Manual Trigger (per site):**
1. User clicks "Refresh Traffic Data" in Traffic tab
2. Modal appears with date range selector
3. System creates TomTom job
4. Progress indicator shows job status (polling)
5. When complete, data auto-saves and priority recalculates
6. UI updates with new data

**Batch Import (admin):**
1. Admin page: "Import Traffic Data"
2. Select date range (default: last quarter)
3. Filter sites: [ ] All sites [ ] Sites without data [ ] Updated >3 months ago
4. Click "Start Import"
5. Queue system processes 5 sites concurrently
6. Progress dashboard shows:
   - Total sites: 2000
   - Completed: 145
   - In Progress: 5
   - Failed: 2
   - Remaining: 1848
7. Email notification when complete

**Automated Quarterly Job (optional):**
- Cron job runs first day of each quarter
- Automatically imports data for all sites
- Sends summary report to stakeholders

#### Bus Passenger Data Import

**You decide the best approach:**

**Option A: Manual Entry**
- Form in site edit page
- Fields: Annual total + 12 monthly fields
- Simple for small updates

**Option B: CSV Bulk Upload**
- Admin uploads CSV with columns: site_id, annual_total, jan, feb, mar, ...
- Validates and imports all at once
- Best for annual updates from transport authority

**Option C: API Integration**
- If Malta transport authority has API
- Automated sync on schedule
- Most scalable long-term

**Option D: Excel Upload with Mapping**
- Upload Excel file
- Map columns to our fields
- Preview before import
- Handle errors gracefully

### Calculation & Performance

**Scoring Recalculation:**

**Triggers:**
1. New TomTom traffic data imported for a site
2. Bus passenger data updated for a site
3. Manual "Recalculate" button clicked
4. Bulk recalculate all sites (after import)

**Process:**
1. Fetch all sites' traffic and passenger data
2. Calculate percentiles for relative scoring
3. Apply weights to each component
4. Generate overall score (0-100)
5. Map score to priority tier (1-10)
6. Generate insights (strengths, weaknesses, recommendations)
7. Save to `site_priority_scores` table
8. Invalidate any caches

**You decide:**
- Should scoring happen in database (PostgreSQL function) or application logic (Node.js)?
- Should scores be cached or calculated on-demand?
- How often should bulk recalculation run? (Daily? Weekly? On-demand only?)

**Performance Optimizations:**
- Create database indexes on filter fields
- Implement pagination for 2000 sites (50-100 per page)
- Consider materialized views for summary statistics
- Cache priority distributions
- Lazy load traffic visualizations (only render when tab opened)
- Use React virtualization for long lists

### Success Criteria

The system should enable the investment team to:

✅ **Quickly identify top opportunities:**
- See all Tier 1-2 sites in one click
- Understand why each site is ranked where it is

✅ **Make data-driven investment decisions:**
- Compare sites objectively using consistent methodology
- Prioritize budget allocation to highest ROI locations

✅ **Understand site characteristics:**
- Vehicle traffic patterns (when, how much, what type of road)
- Bus passenger volumes and trends
- Combined value proposition

✅ **Track changes over time:**
- See how site priority changes quarter-over-quarter
- Identify emerging opportunities (traffic increasing)
- Re-evaluate installed sites

✅ **Communicate to stakeholders:**
- Export priority rankings to CSV
- Clear explanations of scoring methodology
- Visual dashboards for presentations

✅ **Manage data collection:**
- Easy quarterly TomTom data refresh
- Update bus passenger numbers annually
- Monitor data quality (sample sizes, date ranges)

## Implementation Guidelines

### File Structure Suggestion

```
src/
  components/
    sites/
      SiteCard.jsx                    # Existing site card - ADD Traffic tab here
      tabs/
        TrafficTab.jsx                # New - Main traffic analysis tab
        TrafficVisualization.jsx      # New - Google Places style chart
        BusPassengerChart.jsx         # New - Monthly trends
        PriorityScoreCard.jsx         # New - Score breakdown display
        TomTomDataImport.jsx          # New - Import trigger component
    admin/
      TomTomBatchImport.jsx           # New - Batch import interface
      BusPassengerImport.jsx          # New - CSV upload for bus data
  lib/
    tomtom-service.js                 # New - TomTom API integration
    priority-scoring.js               # New - Scoring algorithm
    supabase-client.js                # Existing
  hooks/
    useSiteTraffic.js                 # New - Fetch traffic data
    usePriorityScore.js               # New - Fetch/calculate scores
    useTomTomJob.js                   # New - Monitor TomTom job status
  pages/
    api/
      tomtom/
        analyze-site.js               # New - Single site analysis
        batch-analyze.js              # New - Batch processing
        job-status.js                 # New - Check job status
      scoring/
        calculate.js                  # New - Calculate priority score
        bulk-calculate.js             # New - Recalculate all sites
  scripts/
    import-tomtom-data.js             # New - CLI batch import script
  types/
    traffic.ts                        # New - TypeScript types (if using TS)
```

### Development Phases

**Phase 1: Foundation (Week 1)**
- Set up database schema (tables, indexes, migrations)
- Implement TomTom API integration (service layer)
- Create basic priority scoring algorithm
- Test with 5-10 sample sites

**Phase 2: UI Components (Week 2)**
- Build Traffic tab component structure
- Implement Google Places-style visualization
- Create priority score display
- Add bus passenger chart

**Phase 3: Data Management (Week 3)**
- Build TomTom import UI (single site + batch)
- Implement bus passenger data upload
- Add scoring recalculation logic
- Create admin dashboard

**Phase 4: List Enhancements (Week 4)**
- Add filtering and sorting
- Implement summary statistics
- Create bulk operations
- Add export functionality

**Phase 5: Polish & Testing (Week 5)**
- Performance optimization
- Error handling improvements
- User feedback incorporation
- Documentation

### Design Philosophy

**Transparency First:**
- Users should understand WHY a site has its score
- Show component scores, not just overall
- Provide contextual recommendations

**Performance Matters:**
- 2000 sites should load quickly
- Use progressive loading/lazy rendering
- Cache when appropriate

**Flexibility for Future:**
- Easy to adjust scoring weights
- Can add new components to scoring algorithm
- Extensible for other data sources

**User-Centric:**
- Investment team are the primary users
- Non-technical stakeholders need simple visuals
- Actionable insights over raw numbers

### Questions for You (Windsurf AI) to Decide

As you implement this system, please make decisions on:

1. **Database Architecture:**
   - Normalized tables vs JSON fields for complex data
   - When to use database functions vs application logic
   - Caching strategy

2. **Scoring Algorithm:**
   - Exact weights for each component
   - How to handle missing data (e.g., site with traffic but no bus passengers)
   - Threshold values for Malta context
   - Whether to include additional factors (e.g., proximity to commercial areas)

3. **TomTom Integration:**
   - Queue implementation for batch processing
   - Error recovery strategy
   - How to handle API rate limits
   - Job retry logic

4. **Bus Passenger Data:**
   - Import mechanism (CSV vs manual vs API)
   - Data validation rules
   - How to handle incomplete monthly data

5. **UI/UX Details:**
   - Exact component layouts
   - Color schemes (within Google Places inspiration)
   - Mobile responsiveness priorities
   - Loading states and animations

6. **Performance:**
   - Pagination strategy (infinite scroll vs pages)
   - When to calculate vs cache scores
   - How to optimize for 2000 sites

7. **Additional Features:**
   - Export formats (CSV, Excel, PDF?)
   - Historical tracking implementation
   - Notifications for data updates
   - Any other value-adds you see

### Testing Approach

**Unit Tests:**
- Priority scoring algorithm
- TomTom data processing
- Percentile calculations

**Integration Tests:**
- Database operations
- API endpoints
- TomTom job workflow

**E2E Tests:**
- Complete data import workflow
- Site filtering and sorting
- Score recalculation

**Manual Testing:**
- Test with real Malta coordinates
- Validate TomTom results make sense
- Ensure UI is intuitive for non-technical users

### Documentation Deliverables

Please provide:

1. **Technical Documentation:**
   - Database schema explanation
   - API endpoint documentation
   - Scoring algorithm details (formula, weights, rationale)

2. **User Guide:**
   - How to import TomTom data
   - How to update bus passenger data
   - How to interpret priority scores
   - What each tier (1-10) means for investment

3. **Admin Guide:**
   - Batch import process
   - Troubleshooting TomTom jobs
   - Adjusting scoring weights (for future)

4. **Stakeholder Summary:**
   - One-page explanation of the priority system
   - How it helps investment decisions
   - Interpretation of scores and tiers

## Expected Outcome

After implementation, the investment team should be able to:

1. **Open any site card → Click "Traffic" tab → See:**
   - Clear priority tier (1-10)
   - Google Places-style traffic visualization
   - Bus passenger trends
   - Why the site is ranked where it is
   - Whether it's a good investment

2. **In the sites list:**
   - Filter to "Show only Tier 1-2 Premium sites"
   - Sort by priority score
   - See 150 top sites for immediate installation consideration

3. **Every quarter:**
   - Trigger batch TomTom import
   - System processes all 2000 sites
   - Scores automatically recalculate
   - Updated priorities guide next quarter's installations

4. **For presentations:**
   - Export top 50 sites to CSV
   - Show stakeholders the Google Places visualization
   - Explain scoring methodology with confidence

## Final Notes

- **Favor pragmatism:** Working solution > perfect architecture
- **Make it maintainable:** Clear code, good comments, logical structure
- **Think about the user:** Investment team needs clarity, not complexity
- **Handle errors gracefully:** TomTom jobs can fail, data can be incomplete
- **Build for iteration:** Scoring weights may need adjustment after real-world use

**This is a high-impact system:** It directly guides 6-figure investment decisions. Accuracy, transparency, and reliability are critical.

Good luck! If you have questions or need clarification on any requirements, please ask. Otherwise, use your best judgment and build something great! 🚀
