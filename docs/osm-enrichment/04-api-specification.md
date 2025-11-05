# API Specification - REST Endpoints

**Document:** 04-api-specification.md  
**Status:** Design Complete  
**Last Updated:** 2025-10-31

---

## 🎯 API Overview

Two distinct API surfaces:

1. **Internal API** - For Faces NGO platform use (authenticated)
2. **Programmatic API** - For DSP/SSP partners (token-based)

**Base URLs:**
- Internal: `https://your-domain.com/api/osm`
- Programmatic: `https://your-domain.com/api/programmatic`

---

## 🔒 Authentication

### Internal API
- **Supabase Auth** - JWT token in Authorization header
- **RLS Policies** - Row-level security for Faces-only data

```typescript
headers: {
  'Authorization': 'Bearer <supabase-jwt-token>',
  'Content-Type': 'application/json'
}
```

### Programmatic API
- **API Key** - In header or query parameter
- **Rate Limiting** - Per-key quotas

```typescript
headers: {
  'X-API-Key': '<partner-api-key>',
  'Content-Type': 'application/json'
}
```

---

## 📡 Internal API Endpoints

### 1. Enrich Single Site

**POST** `/api/osm/enrich/single`

Trigger OSM enrichment for a single site.

**Request:**
```json
{
  "siteId": "uuid",
  "forceRefresh": false,
  "options": {
    "radii": [50, 100, 250, 500],
    "includeRoadData": true,
    "includeCoastalDistance": true
  }
}
```

**Response:**
```json
{
  "success": true,
  "jobId": "uuid",
  "status": "processing",
  "estimatedCompletionTime": "2025-10-31T14:30:00Z"
}
```

**Status Codes:**
- `202 Accepted` - Job queued successfully
- `400 Bad Request` - Invalid site ID or options
- `401 Unauthorized` - Missing or invalid auth token
- `404 Not Found` - Site doesn't exist
- `429 Too Many Requests` - Rate limit exceeded

---

### 2. Enrich Batch

**POST** `/api/osm/enrich/batch`

Trigger batch enrichment for multiple sites.

**Request:**
```json
{
  "siteIds": ["uuid1", "uuid2", "uuid3"],
  "forceRefresh": false,
  "priority": "normal",
  "options": {
    "radii": [50, 100, 250, 500]
  }
}
```

**Response:**
```json
{
  "success": true,
  "batchId": "uuid",
  "jobIds": ["uuid1", "uuid2", "uuid3"],
  "totalSites": 3,
  "status": "queued",
  "estimatedCompletionTime": "2025-10-31T15:00:00Z"
}
```

---

### 3. Get Enrichment Data

**GET** `/api/osm/enrichment/:siteId`

Retrieve processed intelligence data for a site.

**Response:**
```json
{
  "success": true,
  "data": {
    "siteId": "uuid",
    "siteCode": "BS_SLM_001",
    "siteName": "Spinola Bay Northbound",
    "coordinates": {
      "lat": 35.9192,
      "lng": 14.4894
    },
    "intelligence": {
      "scores": {
        "walkability": 88,
        "commercialIntensity": 85,
        "tourismScore": 94,
        "transitConnectivity": 76,
        "visibilityScore": 92
      },
      "zoneClassification": {
        "type": "entertainment",
        "subtype": "coastal_tourism",
        "catchmentArea": "high_density_commercial"
      },
      "audienceProfile": {
        "primary": {
          "type": "tourist",
          "confidence": 0.68
        },
        "secondary": {
          "type": "local_commuter",
          "confidence": 0.22
        }
      },
      "premiumTier": 5,
      "targetingTags": [
        "tourism",
        "hospitality",
        "luxury",
        "nightlife",
        "international"
      ]
    },
    "poiCounts": {
      "250m": {
        "hotels": 8,
        "restaurants": 12,
        "retail": 6,
        "entertainment": 15
      },
      "500m": {
        "hotels": 15,
        "restaurants": 28,
        "retail": 19,
        "entertainment": 22
      }
    },
    "roadContext": {
      "roadName": "Triq it-Torri",
      "roadType": "secondary",
      "speedLimit": 40,
      "lanes": 2,
      "hasSidewalk": true,
      "hasLighting": true
    },
    "distanceToCoast": 120,
    "calculatedAt": "2025-10-31T12:00:00Z",
    "expiresAt": "2025-11-30T12:00:00Z"
  }
}
```

---

### 4. Refresh Enrichment

**POST** `/api/osm/refresh/:siteId`

Force re-enrichment of a site (bypasses cache).

**Request:**
```json
{
  "reason": "Data quality issue",
  "options": {
    "radii": [50, 100, 250, 500]
  }
}
```

**Response:**
```json
{
  "success": true,
  "jobId": "uuid",
  "previousEnrichmentDate": "2025-10-15T08:30:00Z",
  "status": "processing"
}
```

---

### 5. List Enrichment Jobs

**GET** `/api/osm/jobs`

List all enrichment jobs with filtering.

**Query Parameters:**
- `status` - Filter by job status (pending, processing, completed, failed)
- `siteId` - Filter by site
- `limit` - Results per page (default: 20, max: 100)
- `offset` - Pagination offset

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "siteId": "uuid",
      "siteName": "Spinola Bay Northbound",
      "jobType": "single_site",
      "status": "completed",
      "progress": 100,
      "submittedAt": "2025-10-31T12:00:00Z",
      "completedAt": "2025-10-31T12:05:30Z",
      "duration": "5m30s"
    }
  ],
  "pagination": {
    "total": 150,
    "limit": 20,
    "offset": 0,
    "hasMore": true
  }
}
```

---

### 6. Get Job Status

**GET** `/api/osm/jobs/:jobId`

Get detailed status of an enrichment job.

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "siteId": "uuid",
    "jobType": "batch_import",
    "status": "processing",
    "progress": 65.5,
    "totalQueries": 26,
    "completedQueries": 1310,
    "failedQueries": 0,
    "submittedAt": "2025-10-31T10:00:00Z",
    "startedAt": "2025-10-31T10:01:00Z",
    "estimatedCompletion": "2025-10-31T14:30:00Z",
    "logs": [
      {
        "timestamp": "2025-10-31T12:00:00Z",
        "level": "info",
        "message": "Processed 1000 sites"
      }
    ]
  }
}
```

---

### 7. Cancel Job

**POST** `/api/osm/jobs/:jobId/cancel`

Cancel a running enrichment job.

**Response:**
```json
{
  "success": true,
  "message": "Job cancelled successfully",
  "jobId": "uuid",
  "status": "cancelled"
}
```

---

### 8. Get Intelligence Summary

**GET** `/api/osm/intelligence/summary`

Get summary statistics of enriched sites.

**Query Parameters:**
- `zoneType` - Filter by zone (residential, commercial, tourist, etc.)
- `premiumTier` - Filter by tier (1-5)
- `audienceType` - Filter by primary audience

**Response:**
```json
{
  "success": true,
  "data": {
    "totalSitesEnriched": 1847,
    "lastEnrichmentDate": "2025-10-31T12:00:00Z",
    "byZoneType": {
      "commercial": 523,
      "residential": 412,
      "tourist": 298,
      "entertainment": 187,
      "mixed": 427
    },
    "byPremiumTier": {
      "tier5": 145,
      "tier4": 387,
      "tier3": 621,
      "tier2": 458,
      "tier1": 236
    },
    "averageScores": {
      "walkability": 72.3,
      "commercialIntensity": 58.7,
      "tourismScore": 45.2,
      "transitConnectivity": 65.8,
      "visibilityScore": 69.4
    }
  }
}
```

---

## 🌐 Programmatic API Endpoints

### 1. Get Available Inventory

**GET** `/api/programmatic/inventory`

Retrieve list of available bus shelter inventory with intelligence data.

**Query Parameters:**
- `available` - Filter by availability (true/false)
- `zone` - Filter by zone type
- `premiumTier` - Minimum premium tier (1-5)
- `audience` - Primary audience type
- `tags` - Comma-separated targeting tags
- `minImpressions` - Minimum daily impressions
- `limit` - Results per page (default: 50, max: 500)
- `offset` - Pagination

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "assetId": "BS_SLM_001",
      "name": "Spinola Bay Northbound",
      "coordinates": {
        "lat": 35.9192,
        "lng": 14.4894
      },
      "inventory": {
        "available": true,
        "formats": ["6-sheet", "digital-screen"],
        "dimensions": "1200x1800mm",
        "illuminated": true
      },
      "audience": {
        "dailyImpressions": 21247,
        "passengerFootfall": 2847,
        "vehicleTraffic": 18400,
        "dwellTimeSeconds": 180,
        "primaryDemographic": {
          "type": "tourist",
          "confidence": 0.68,
          "ageRange": "25-45",
          "incomeLevel": "high"
        }
      },
      "context": {
        "zone": "entertainment_district",
        "tourismScore": 94,
        "commercialIntensity": 85,
        "premiumTier": 5,
        "visibilityScore": 92
      },
      "targeting": {
        "categories": ["tourism", "hospitality", "entertainment", "luxury"],
        "audienceSegments": ["tourists", "expats", "young_professionals"],
        "brands": ["hotels", "restaurants", "nightlife", "events"],
        "languages": ["en", "it", "de"]
      },
      "performance": {
        "peakHours": [18, 19, 20, 21, 22],
        "peakDays": ["friday", "saturday"],
        "seasonalPeak": "summer",
        "weatherDependent": true
      },
      "pricing": {
        "baseCPM": 25.00,
        "tierMultiplier": 1.8,
        "timeOfDayModifiers": {
          "morning": 1.0,
          "afternoon": 1.2,
          "evening": 1.5,
          "night": 1.3
        }
      }
    }
  ],
  "pagination": {
    "total": 1847,
    "limit": 50,
    "offset": 0,
    "hasMore": true
  },
  "meta": {
    "requestId": "uuid",
    "timestamp": "2025-10-31T12:00:00Z",
    "quotaRemaining": 9750
  }
}
```

---

### 2. Get Site Details

**GET** `/api/programmatic/site/:assetId`

Get detailed intelligence for a specific site.

**Response:** (Same structure as Internal API enrichment endpoint)

---

### 3. Query Inventory

**POST** `/api/programmatic/query`

Advanced filtering and querying of inventory.

**Request:**
```json
{
  "filters": {
    "coordinates": {
      "center": {
        "lat": 35.9000,
        "lng": 14.5000
      },
      "radiusKm": 2.5
    },
    "audience": {
      "types": ["tourist", "business"],
      "minConfidence": 0.6
    },
    "context": {
      "zones": ["commercial", "entertainment"],
      "minTourismScore": 70,
      "minVisibilityScore": 80
    },
    "targeting": {
      "tags": ["tourism", "luxury", "nightlife"],
      "matchAny": true
    },
    "performance": {
      "minDailyImpressions": 10000,
      "peakHours": [18, 19, 20, 21]
    }
  },
  "sort": {
    "field": "pricing.baseCPM",
    "order": "asc"
  },
  "limit": 20
}
```

**Response:** (Same structure as inventory list)

---

### 4. Get Campaign Recommendations

**POST** `/api/programmatic/recommendations`

Get AI-powered site recommendations for a campaign.

**Request:**
```json
{
  "campaign": {
    "objective": "brand_awareness",
    "targetAudience": {
      "type": "tourist",
      "demographics": {
        "ageRange": "25-45",
        "incomeLevel": "high",
        "interests": ["travel", "dining", "entertainment"]
      }
    },
    "budget": {
      "total": 5000,
      "currency": "EUR"
    },
    "duration": {
      "start": "2025-11-01",
      "end": "2025-11-30"
    },
    "targeting": {
      "tags": ["tourism", "hospitality", "luxury"],
      "zones": ["entertainment", "commercial"]
    }
  }
}
```

**Response:**
```json
{
  "success": true,
  "recommendations": [
    {
      "assetId": "BS_SLM_001",
      "name": "Spinola Bay Northbound",
      "matchScore": 0.95,
      "reasons": [
        "High tourism score (94/100)",
        "Target audience match (tourist 68%)",
        "Premium location (tier 5)",
        "Peak hours alignment"
      ],
      "estimatedImpressions": 637410,
      "estimatedCost": 1593.52,
      "suggestedDuration": "full_month"
    }
  ],
  "summary": {
    "totalRecommended": 12,
    "estimatedReach": 3847250,
    "estimatedBudget": 4985.60,
    "averageMatchScore": 0.87
  }
}
```

---

## 🔧 API Implementation

### 1. Route Handler (Next.js API Routes)

**File:** `src/pages/api/osm/enrich/single.ts`

```typescript
import { NextApiRequest, NextApiResponse } from 'next';
import { createServerSupabaseClient } from '@supabase/auth-helpers-nextjs';
import { osmEnrichmentClient } from '@/lib/osm/enrichment-client';
import { osmJobQueue } from '@/lib/osm/job-queue';

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    // Auth check
    const supabase = createServerSupabaseClient({ req, res });
    const { data: { session } } = await supabase.auth.getSession();
    
    if (!session) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    // Validate request
    const { siteId, forceRefresh, options } = req.body;
    if (!siteId) {
      return res.status(400).json({ error: 'siteId is required' });
    }

    // Get site data
    const { data: site, error: siteError } = await supabase
      .from('bus_stop_refs')
      .select('*')
      .eq('id', siteId)
      .single();

    if (siteError || !site) {
      return res.status(404).json({ error: 'Site not found' });
    }

    // Queue enrichment job
    const job = await osmJobQueue.submitJob({
      siteId: site.id,
      latitude: site.latitude,
      longitude: site.longitude,
      jobType: 'single_site',
      forceRefresh,
      options
    });

    return res.status(202).json({
      success: true,
      jobId: job.id,
      status: job.status,
      estimatedCompletionTime: job.estimatedCompletion
    });

  } catch (error) {
    console.error('Enrichment error:', error);
    return res.status(500).json({ 
      error: 'Internal server error',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}
```

---

### 2. Programmatic API Middleware

**File:** `src/middleware/programmaticAuth.ts`

```typescript
import { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';

export async function validateProgrammaticAuth(
  req: NextApiRequest,
  res: NextApiResponse,
  next: () => void
) {
  const apiKey = req.headers['x-api-key'] || req.query.apiKey;

  if (!apiKey) {
    return res.status(401).json({ error: 'API key required' });
  }

  try {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    // Validate API key
    const { data: integration, error } = await supabase
      .from('api_integrations')
      .select('*')
      .eq('api_key', apiKey)
      .eq('status', 'active')
      .single();

    if (error || !integration) {
      return res.status(401).json({ error: 'Invalid API key' });
    }

    // Check rate limits
    const { data: rateLimitCheck } = await supabase.rpc(
      'check_rate_limit',
      { integration_id: integration.id }
    );

    if (!rateLimitCheck.allowed) {
      return res.status(429).json({ 
        error: 'Rate limit exceeded',
        retryAfter: rateLimitCheck.retryAfter
      });
    }

    // Increment request counter
    await supabase.rpc('increment_api_requests', {
      integration_id: integration.id
    });

    // Attach integration to request
    (req as any).integration = integration;
    next();

  } catch (error) {
    console.error('Auth middleware error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
```

---

## 📊 Rate Limiting

### Internal API
- **50 requests/minute** per user
- **500 requests/hour** per user
- Burst allowance: 10 requests

### Programmatic API
- **100 requests/minute** per API key
- **10,000 requests/day** per API key
- Configurable per partner

### Implementation
```typescript
// Redis-based rate limiter
import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

const ratelimit = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.slidingWindow(100, '1 m'),
  analytics: true
});
```

---

## ✅ API Checklist

- [x] Internal API endpoint specifications
- [x] Programmatic API endpoint specifications
- [x] Authentication strategies
- [x] Rate limiting design
- [x] Error handling patterns
- [x] Response formats
- [x] Pagination standards
- [ ] OpenAPI/Swagger documentation (generate)
- [ ] SDK generation (TypeScript, Python)
- [ ] Integration tests
- [ ] Load testing

---

**Next Document:** [05-ui-dashboard-design.md](./05-ui-dashboard-design.md) - Site Intelligence Dashboard UI components and layouts
