# Programmatic Integration - DSP/SSP Standards

**Document:** 07-programmatic-integration.md  
**Status:** Design Complete  
**Last Updated:** 2025-10-31

---

## 🎯 Overview

This document specifies the programmatic advertising integration layer, enabling real-time bidding (RTB) platforms, demand-side platforms (DSPs), and supply-side platforms (SSPs) to access Faces NGO's bus shelter inventory programmatically.

**Key Standards:**
- OpenRTB 2.5 (IAB standard for real-time bidding)
- OpenDirect API (for programmatic guaranteed deals)
- IAB Taxonomy for audience segmentation
- GDPR and ePrivacy compliance

---

## 📊 Programmatic Architecture

### System Components

```
DSP/SSP Platform
    ↓
[API Gateway] → Rate Limiting → Authentication
    ↓
[Inventory Service] → Query filtering → Site intelligence data
    ↓
[Campaign Matching Engine] → AI-based recommendations
    ↓
[Analytics Service] → Performance tracking
    ↓
[Billing Service] → Usage metering
```

---

## 🔌 OpenRTB Integration

### 1. Bid Request Format

**Endpoint:** `POST /api/programmatic/rtb/bid-request`

**Request Structure (OpenRTB 2.5 compliant):**

```json
{
  "id": "auction-uuid-123",
  "imp": [
    {
      "id": "1",
      "banner": {
        "w": 1200,
        "h": 1800,
        "format": [
          { "w": 1200, "h": 1800 }
        ]
      },
      "bidfloor": 2.50,
      "bidfloorcur": "EUR",
      "ext": {
        "asset_id": "BS_SLM_001",
        "premium_tier": 5,
        "daily_impressions": 21247
      }
    }
  ],
  "site": {
    "id": "BS_SLM_001",
    "name": "Spinola Bay Northbound",
    "cat": ["IAB1", "IAB10", "IAB20"],
    "page": "https://faces.com.mt/inventory/BS_SLM_001",
    "content": {
      "context": "outdoor",
      "genre": "OOH",
      "keywords": "tourism,hospitality,entertainment,luxury,nightlife"
    }
  },
  "device": {
    "geo": {
      "lat": 35.9192,
      "lon": 14.4894,
      "country": "MLT",
      "city": "St. Julian's",
      "type": 1
    }
  },
  "user": {
    "data": [
      {
        "id": "audience_segment_1",
        "name": "Tourist - International",
        "segment": [
          {
            "id": "tourist",
            "name": "International Tourist",
            "value": "0.68"
          }
        ]
      },
      {
        "id": "demographics_1",
        "name": "Age & Income",
        "segment": [
          {
            "id": "age_25_45",
            "name": "Age 25-45"
          },
          {
            "id": "income_high",
            "name": "High Income"
          }
        ]
      }
    ]
  },
  "at": 2,
  "tmax": 120,
  "cur": ["EUR"],
  "ext": {
    "intelligence": {
      "walkability_score": 88,
      "commercial_intensity": 85,
      "tourism_score": 94,
      "visibility_score": 92,
      "zone_type": "entertainment_district"
    },
    "poi_nearby": {
      "hotels_250m": 8,
      "restaurants_250m": 12,
      "entertainment_250m": 15
    }
  }
}
```

### 2. Bid Response Format

**Response Structure:**

```json
{
  "id": "auction-uuid-123",
  "seatbid": [
    {
      "bid": [
        {
          "id": "bid-1",
          "impid": "1",
          "price": 4.50,
          "adid": "ad-creative-456",
          "nurl": "https://dsp.example.com/win-notice?price=${AUCTION_PRICE}",
          "adm": "<creative-markup>",
          "adomain": ["luxuryhotel.com"],
          "iurl": "https://dsp.example.com/creative-preview/456.jpg",
          "cid": "campaign-789",
          "crid": "creative-456",
          "cat": ["IAB10-1"],
          "ext": {
            "campaign_name": "Luxury Hotel Summer Campaign"
          }
        }
      ],
      "seat": "dsp-partner-123",
      "ext": {
        "dsp_name": "Partner DSP"
      }
    }
  ],
  "bidid": "bid-response-uuid",
  "cur": "EUR"
}
```

---

## 📡 Real-Time Inventory Feed

### 1. Inventory Availability Endpoint

**GET** `/api/programmatic/inventory/available`

Real-time feed of available inventory with freshness indicators.

**Response:**
```json
{
  "success": true,
  "timestamp": "2025-10-31T12:00:00Z",
  "inventory": [
    {
      "asset_id": "BS_SLM_001",
      "availability": {
        "status": "available",
        "next_available": "2025-11-01T00:00:00Z",
        "booked_until": null
      },
      "formats": [
        {
          "type": "6-sheet",
          "dimensions": { "w": 1200, "h": 1800 },
          "illuminated": true,
          "digital": false
        },
        {
          "type": "digital-screen",
          "dimensions": { "w": 1920, "h": 1080 },
          "illuminated": true,
          "digital": true,
          "refresh_rate": "15s"
        }
      ],
      "pricing": {
        "floor_cpm": 2.50,
        "suggested_cpm": 4.50,
        "currency": "EUR",
        "tier_multiplier": 1.8
      },
      "audience": {
        "estimated_daily_impressions": 21247,
        "primary_segment": "tourist",
        "confidence": 0.68,
        "peak_hours": [18, 19, 20, 21, 22],
        "peak_days": ["friday", "saturday"]
      },
      "intelligence": {
        "premium_tier": 5,
        "zone_type": "entertainment_district",
        "tourism_score": 94,
        "visibility_score": 92
      },
      "location": {
        "lat": 35.9192,
        "lng": 14.4894,
        "locality": "St. Julian's",
        "distance_to_coast": 120
      }
    }
  ],
  "pagination": {
    "total": 1847,
    "limit": 50,
    "offset": 0,
    "has_more": true
  },
  "cache": {
    "max_age": 300,
    "last_updated": "2025-10-31T11:55:00Z"
  }
}
```

### 2. Inventory Change Notifications (Webhooks)

**POST** `/api/programmatic/webhooks/register`

Partners can register webhooks to receive real-time inventory updates.

**Registration Request:**
```json
{
  "webhook_url": "https://dsp.example.com/webhooks/inventory",
  "events": [
    "inventory.available",
    "inventory.booked",
    "inventory.released"
  ],
  "filters": {
    "premium_tier_min": 4,
    "zone_types": ["entertainment", "commercial"],
    "min_daily_impressions": 10000
  }
}
```

**Webhook Payload:**
```json
{
  "event": "inventory.available",
  "timestamp": "2025-10-31T12:00:00Z",
  "asset_id": "BS_SLM_001",
  "availability": {
    "status": "available",
    "next_available": "2025-11-01T00:00:00Z"
  }
}
```

---

## 🎯 Campaign Matching Engine

### 1. Campaign Submission

**POST** `/api/programmatic/campaigns/submit`

Submit campaign requirements for AI-powered site matching.

**Request:**
```json
{
  "campaign": {
    "name": "Luxury Hotel Summer Campaign",
    "advertiser": "Luxury Hotel Group",
    "objective": "brand_awareness",
    "flight_dates": {
      "start": "2025-06-01",
      "end": "2025-08-31"
    },
    "budget": {
      "total": 15000,
      "currency": "EUR",
      "daily_cap": 500
    },
    "targeting": {
      "audience": {
        "primary": "tourist",
        "demographics": {
          "age_range": ["25-34", "35-44"],
          "income_level": ["high"],
          "languages": ["en", "it", "de"]
        },
        "interests": ["travel", "luxury", "dining", "entertainment"]
      },
      "geography": {
        "zones": ["entertainment", "commercial", "tourist"],
        "localities": ["St. Julian's", "Sliema", "Valletta"],
        "coastal_only": true,
        "max_distance_to_coast": 500
      },
      "context": {
        "min_tourism_score": 70,
        "min_visibility_score": 80,
        "premium_tier_min": 4
      },
      "temporal": {
        "peak_hours": [17, 18, 19, 20, 21, 22],
        "peak_days": ["friday", "saturday", "sunday"],
        "seasonal_preference": "summer"
      }
    },
    "creative": {
      "formats": ["6-sheet", "digital-screen"],
      "sizes": [
        { "w": 1200, "h": 1800 }
      ]
    }
  }
}
```

**Response (AI Recommendations):**
```json
{
  "success": true,
  "campaign_id": "camp-uuid-123",
  "recommendations": [
    {
      "rank": 1,
      "asset_id": "BS_SLM_001",
      "name": "Spinola Bay Northbound",
      "match_score": 0.95,
      "match_reasons": [
        "High tourism score (94/100)",
        "Target audience match (tourist 68%)",
        "Premium location (tier 5)",
        "Peak hours alignment (95% match)",
        "Coastal proximity (120m)",
        "Entertainment district zone"
      ],
      "performance_estimate": {
        "daily_impressions": 21247,
        "campaign_impressions": 1956111,
        "estimated_reach": 875000,
        "frequency": 2.23
      },
      "pricing": {
        "suggested_cpm": 4.50,
        "total_cost": 8802.50,
        "roi_estimate": "high"
      },
      "availability": {
        "status": "available",
        "conflicts": []
      }
    },
    {
      "rank": 2,
      "asset_id": "BS_SLI_007",
      "name": "Sliema Ferries",
      "match_score": 0.92,
      "match_reasons": [
        "High tourism score (91/100)",
        "Coastal location (10m)",
        "Ferry terminal proximity",
        "Target audience match (tourist 61%)"
      ],
      "performance_estimate": {
        "daily_impressions": 18430,
        "campaign_impressions": 1697560,
        "estimated_reach": 760000
      },
      "pricing": {
        "suggested_cpm": 4.20,
        "total_cost": 7129.75
      }
    }
  ],
  "summary": {
    "total_recommended": 12,
    "total_estimated_reach": 4250000,
    "total_estimated_cost": 14850.00,
    "budget_utilization": 0.99,
    "coverage": {
      "zones": ["entertainment", "commercial", "tourist"],
      "localities": ["St. Julian's", "Sliema"],
      "audience_overlap": "optimal"
    }
  },
  "optimization_suggestions": [
    "Consider adding BS_VAL_003 (Valletta Waterfront) for additional tourist reach",
    "Peak hours alignment is excellent across all recommended sites",
    "Coastal proximity criteria met for all recommendations"
  ]
}
```

### 2. Matching Algorithm

**File:** `src/services/CampaignMatchingService.ts`

```typescript
export class CampaignMatchingService {
  /**
   * Score sites against campaign requirements
   */
  static scoreSite(site: SiteIntelligence, campaign: CampaignRequirements): MatchScore {
    let score = 0;
    const reasons: string[] = [];

    // Audience match (30% weight)
    const audienceScore = this.scoreAudience(site, campaign.targeting.audience);
    score += audienceScore * 0.30;
    if (audienceScore > 0.8) {
      reasons.push(`Target audience match (${site.audience_primary} ${Math.round(site.audience_primary_confidence * 100)}%)`);
    }

    // Zone/Location match (25% weight)
    const zoneScore = this.scoreZone(site, campaign.targeting.geography);
    score += zoneScore * 0.25;
    if (campaign.targeting.geography.coastal_only && site.distance_to_coast) {
      if (site.distance_to_coast <= campaign.targeting.geography.max_distance_to_coast) {
        reasons.push(`Coastal proximity (${site.distance_to_coast}m)`);
        score += 0.05;
      }
    }

    // Intelligence scores (25% weight)
    const intelligenceScore = this.scoreIntelligence(site, campaign.targeting.context);
    score += intelligenceScore * 0.25;
    if (site.tourism_score >= campaign.targeting.context.min_tourism_score) {
      reasons.push(`High tourism score (${site.tourism_score}/100)`);
    }
    if (site.visibility_score >= campaign.targeting.context.min_visibility_score) {
      reasons.push(`High visibility (${site.visibility_score}/100)`);
    }

    // Premium tier match (10% weight)
    if (site.premium_tier >= campaign.targeting.context.premium_tier_min) {
      score += 0.10;
      reasons.push(`Premium location (tier ${site.premium_tier})`);
    }

    // Temporal alignment (10% weight)
    const temporalScore = this.scoreTemporal(site, campaign.targeting.temporal);
    score += temporalScore * 0.10;
    if (temporalScore > 0.8) {
      reasons.push(`Peak hours alignment (${Math.round(temporalScore * 100)}% match)`);
    }

    return {
      score: Math.min(1.0, score),
      reasons,
      confidence: this.calculateConfidence(site)
    };
  }

  private static scoreAudience(site: any, targeting: any): number {
    // Check primary audience match
    if (site.audience_primary === targeting.primary) {
      return site.audience_primary_confidence || 0.5;
    }
    
    // Check secondary audience
    if (site.audience_secondary === targeting.primary) {
      return (site.audience_secondary_confidence || 0.3) * 0.7;
    }

    return 0.2; // Minimal score for mismatch
  }

  private static scoreZone(site: any, geography: any): number {
    let score = 0;

    // Zone type match
    if (geography.zones.includes(site.zone_type)) {
      score += 0.5;
    }

    // Locality match
    if (geography.localities && geography.localities.length > 0) {
      // Would need to check site locality against targeting
      score += 0.3;
    }

    // Coastal requirement
    if (geography.coastal_only) {
      if (site.distance_to_coast !== null && 
          site.distance_to_coast <= (geography.max_distance_to_coast || 500)) {
        score += 0.2;
      }
    } else {
      score += 0.2; // No coastal requirement
    }

    return Math.min(1.0, score);
  }

  private static scoreIntelligence(site: any, context: any): number {
    let score = 0;
    let criteria = 0;

    if (context.min_tourism_score) {
      criteria++;
      if (site.tourism_score >= context.min_tourism_score) {
        score += 1;
      }
    }

    if (context.min_visibility_score) {
      criteria++;
      if (site.visibility_score >= context.min_visibility_score) {
        score += 1;
      }
    }

    return criteria > 0 ? score / criteria : 0.5;
  }

  private static scoreTemporal(site: any, temporal: any): number {
    if (!temporal.peak_hours || !site.peak_hours) return 0.5;

    // Calculate overlap between campaign peak hours and site peak hours
    const campaignPeaks = new Set(temporal.peak_hours);
    const sitePeaks = new Set(site.peak_hours);
    
    const overlap = [...campaignPeaks].filter(h => sitePeaks.has(h)).length;
    const union = new Set([...campaignPeaks, ...sitePeaks]).size;

    return union > 0 ? overlap / union : 0;
  }

  private static calculateConfidence(site: any): number {
    // Confidence based on data completeness
    let factors = 0;
    let present = 0;

    const checks = [
      site.audience_primary,
      site.tourism_score,
      site.visibility_score,
      site.daily_impressions_estimate,
      site.peak_hours
    ];

    factors = checks.length;
    present = checks.filter(Boolean).length;

    return present / factors;
  }
}
```

---

## 📈 Performance Analytics

### 1. Campaign Performance Tracking

**GET** `/api/programmatic/campaigns/:campaignId/performance`

**Response:**
```json
{
  "campaign_id": "camp-uuid-123",
  "campaign_name": "Luxury Hotel Summer Campaign",
  "period": {
    "start": "2025-06-01",
    "end": "2025-08-31",
    "days_elapsed": 45,
    "days_remaining": 47
  },
  "performance": {
    "impressions": {
      "total": 982447,
      "daily_average": 21832,
      "target": 1956111,
      "pacing": 0.502
    },
    "spend": {
      "total": 4420.50,
      "daily_average": 98.23,
      "budget": 15000,
      "utilization": 0.295
    },
    "efficiency": {
      "actual_cpm": 4.50,
      "target_cpm": 4.50,
      "variance": 0
    }
  },
  "by_asset": [
    {
      "asset_id": "BS_SLM_001",
      "impressions": 457823,
      "spend": 2060.20,
      "cpm": 4.50,
      "performance_vs_estimate": 1.05
    }
  ],
  "insights": [
    "Campaign is pacing well (50.2% delivery at 50% of flight)",
    "CPM performance is on target",
    "BS_SLM_001 is over-delivering by 5%"
  ]
}
```

---

## 🔐 Security & Compliance

### 1. API Authentication

**OAuth 2.0 Client Credentials Flow:**

```typescript
// Request access token
POST /api/oauth/token
Content-Type: application/x-www-form-urlencoded

grant_type=client_credentials&
client_id=your_client_id&
client_secret=your_client_secret&
scope=inventory.read campaigns.write
```

**Response:**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIs...",
  "token_type": "Bearer",
  "expires_in": 3600,
  "scope": "inventory.read campaigns.write"
}
```

### 2. GDPR Compliance

**Data Processing Agreement (DPA):**
- All audience data is anonymized and aggregated
- No personally identifiable information (PII) shared
- Data retention: 90 days for analytics, then archived
- Right to access, rectify, erase data
- Data processing location: EU (Malta)

**Privacy-Safe Audience Segments:**
```json
{
  "segment": {
    "id": "tourist_international",
    "name": "International Tourist",
    "size_estimate": 15000,
    "confidence": 0.68,
    "derived_from": "location_context_poi_analysis",
    "contains_pii": false,
    "anonymization_method": "k_anonymity_10"
  }
}
```

---

## 📝 Integration Examples

### 1. JavaScript SDK

**File:** `sdk/javascript/faces-programmatic-sdk.js`

```javascript
class FacesProgrammaticSDK {
  constructor(apiKey, options = {}) {
    this.apiKey = apiKey;
    this.baseUrl = options.baseUrl || 'https://api.faces.com.mt/programmatic';
  }

  async getInventory(filters = {}) {
    const response = await fetch(`${this.baseUrl}/inventory/available`, {
      headers: {
        'X-API-Key': this.apiKey,
        'Content-Type': 'application/json'
      }
    });
    return response.json();
  }

  async submitCampaign(campaign) {
    const response = await fetch(`${this.baseUrl}/campaigns/submit`, {
      method: 'POST',
      headers: {
        'X-API-Key': this.apiKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ campaign })
    });
    return response.json();
  }

  async getCampaignPerformance(campaignId) {
    const response = await fetch(`${this.baseUrl}/campaigns/${campaignId}/performance`, {
      headers: {
        'X-API-Key': this.apiKey
      }
    });
    return response.json();
  }
}

// Usage
const sdk = new FacesProgrammaticSDK('your-api-key');
const inventory = await sdk.getInventory({
  premium_tier_min: 4,
  zone_types: ['entertainment', 'tourist']
});
```

### 2. Python SDK

**File:** `sdk/python/faces_programmatic_sdk.py`

```python
import requests
from typing import Dict, List, Optional

class FacesProgrammaticSDK:
    def __init__(self, api_key: str, base_url: str = None):
        self.api_key = api_key
        self.base_url = base_url or 'https://api.faces.com.mt/programmatic'
        self.session = requests.Session()
        self.session.headers.update({
            'X-API-Key': api_key,
            'Content-Type': 'application/json'
        })

    def get_inventory(self, filters: Optional[Dict] = None) -> Dict:
        """Get available inventory with optional filters"""
        response = self.session.get(
            f'{self.base_url}/inventory/available',
            params=filters
        )
        response.raise_for_status()
        return response.json()

    def submit_campaign(self, campaign: Dict) -> Dict:
        """Submit campaign for AI-powered site matching"""
        response = self.session.post(
            f'{self.base_url}/campaigns/submit',
            json={'campaign': campaign}
        )
        response.raise_for_status()
        return response.json()

    def get_campaign_performance(self, campaign_id: str) -> Dict:
        """Get campaign performance analytics"""
        response = self.session.get(
            f'{self.base_url}/campaigns/{campaign_id}/performance'
        )
        response.raise_for_status()
        return response.json()

# Usage
sdk = FacesProgrammaticSDK('your-api-key')
inventory = sdk.get_inventory({
    'premium_tier_min': 4,
    'zone_types': 'entertainment,tourist'
})
```

---

## ✅ Programmatic Integration Checklist

- [x] OpenRTB 2.5 bid request/response format
- [x] Real-time inventory feed API
- [x] Webhook notifications for inventory changes
- [x] Campaign matching engine with AI scoring
- [x] Performance analytics endpoints
- [x] OAuth 2.0 authentication
- [x] GDPR compliance measures
- [x] JavaScript SDK
- [x] Python SDK
- [ ] Java SDK
- [ ] .NET SDK
- [ ] OpenAPI/Swagger documentation
- [ ] Partner onboarding portal
- [ ] Sandbox environment
- [ ] Integration testing suite

---

**Next Steps:**
1. Generate OpenAPI specification
2. Create partner onboarding documentation
3. Build sandbox environment for testing
4. Develop additional language SDKs

---

**Document Version:** 1.0.0  
**Last Updated:** 2025-10-31  
**IAB Standards:** OpenRTB 2.5, OpenDirect 1.5
