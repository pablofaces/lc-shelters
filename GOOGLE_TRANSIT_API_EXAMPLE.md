# Google Directions API - Transit Route Data Example

## 🎯 **What We Can Extract**

Using Google Directions API with `TRANSIT` mode, we can get route numbers for each bus stop!

---

## 📍 **Example: VLT 02 (Lascaris, Valletta)**

**Stop Details:**
- **tm_ref:** VLT 02
- **Location:** Lascaris, Valletta
- **Coordinates:** 35.8939835, 14.5125692

---

## 🔍 **API Request**

```bash
POST https://routes.googleapis.com/directions/v2:computeRoutes

Headers:
- Content-Type: application/json
- X-Goog-Api-Key: YOUR_API_KEY
- X-Goog-FieldMask: routes.legs.steps.transitDetails

Body:
{
  "origin": {
    "location": {
      "latLng": {
        "latitude": 35.8939835,
        "longitude": 14.5125692
      }
    }
  },
  "destination": {
    "address": "Sliema, Malta"
  },
  "travelMode": "TRANSIT",
  "computeAlternativeRoutes": true
}
```

---

## 📊 **Expected Response (Based on Google Documentation)**

```json
{
  "routes": [
    {
      "legs": [
        {
          "steps": [
            {
              "transitDetails": {
                "stopDetails": {
                  "departureStop": {
                    "name": "Lascaris",
                    "location": {
                      "latLng": {
                        "latitude": 35.8939835,
                        "longitude": 14.5125692
                      }
                    }
                  },
                  "arrivalStop": {
                    "name": "Sliema Ferries",
                    "location": {
                      "latLng": {
                        "latitude": 35.9050,
                        "longitude": 14.5070
                      }
                    }
                  },
                  "departureTime": "2025-11-11T14:30:00Z",
                  "arrivalTime": "2025-11-11T14:45:00Z"
                },
                "transitLine": {
                  "agencies": [
                    {
                      "name": "Malta Public Transport",
                      "uri": "https://www.publictransport.com.mt/"
                    }
                  ],
                  "name": "Valletta - Sliema",
                  "nameShort": "13",           // ⭐ THIS IS THE ROUTE NUMBER!
                  "color": "#0066cc",
                  "vehicle": {
                    "name": {
                      "text": "Bus"
                    },
                    "type": "BUS"
                  }
                },
                "headsign": "Sliema",
                "stopCount": 8
              }
            }
          ]
        }
      ]
    },
    {
      "legs": [
        {
          "steps": [
            {
              "transitDetails": {
                "stopDetails": {
                  "departureStop": {
                    "name": "Lascaris",
                    "location": {
                      "latLng": {
                        "latitude": 35.8939835,
                        "longitude": 14.5125692
                      }
                    }
                  },
                  "arrivalStop": {
                    "name": "Sliema Ferries",
                    "location": {
                      "latLng": {
                        "latitude": 35.9050,
                        "longitude": 14.5070
                      }
                    }
                  },
                  "departureTime": "2025-11-11T14:35:00Z",
                  "arrivalTime": "2025-11-11T14:50:00Z"
                },
                "transitLine": {
                  "agencies": [
                    {
                      "name": "Malta Public Transport",
                      "uri": "https://www.publictransport.com.mt/"
                    }
                  ],
                  "name": "Valletta - Sliema via Msida",
                  "nameShort": "14",           // ⭐ ANOTHER ROUTE NUMBER!
                  "color": "#0066cc",
                  "vehicle": {
                    "name": {
                      "text": "Bus"
                    },
                    "type": "BUS"
                  }
                },
                "headsign": "Sliema",
                "stopCount": 10
              }
            }
          ]
        }
      ]
    }
  ]
}
```

---

## ✅ **What We Extract**

From each route alternative, we extract:

1. **`transitLine.nameShort`** → `"13"`, `"14"` (Route numbers!)
2. **`transitLine.name`** → Full route name
3. **`stopDetails.departureStop.name`** → Confirms it's the right stop
4. **`vehicle.type`** → Confirms it's a BUS

---

## 🔄 **Strategy to Get All Routes**

To find ALL routes serving a stop, we query from that stop to multiple destinations:

### **Destinations to Query:**
1. **Valletta** (capital - most routes go here)
2. **Sliema** (major hub)
3. **St. Julian's** (tourist area)
4. **Bugibba** (northern hub)
5. **Airport** (major destination)
6. **Marsaxlokk** (southern destination)
7. **Mosta** (central)
8. **Rabat/Mdina** (western)

By querying 8 destinations with `computeAlternativeRoutes: true`, we'll likely capture most/all routes serving each stop.

---

## 💰 **Cost Calculation**

**Google Routes API Pricing:**
- Basic: $5.00 per 1,000 requests
- Advanced (with traffic): $10.00 per 1,000 requests

**For Our Use Case:**
- 1,975 stops × 8 destinations = **15,800 requests**
- Cost: **$79 - $158** (one-time)

**Monthly Refresh (optional):**
- Same calculation = **$79 - $158/month**

---

## 🚀 **Implementation Plan**

### **Edge Function: `extract-routes-from-google`**

```typescript
// For each bus stop:
const destinations = [
  "Valletta, Malta",
  "Sliema, Malta",
  "St. Julian's, Malta",
  "Bugibba, Malta",
  "Malta International Airport",
  "Marsaxlokk, Malta",
  "Mosta, Malta",
  "Rabat, Malta"
];

const routes = new Set();

for (const destination of destinations) {
  const response = await fetch('https://routes.googleapis.com/directions/v2:computeRoutes', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': GOOGLE_API_KEY,
      'X-Goog-FieldMask': 'routes.legs.steps.transitDetails'
    },
    body: JSON.stringify({
      origin: { location: { latLng: { latitude: stop.lat, longitude: stop.lng } } },
      destination: { address: destination },
      travelMode: 'TRANSIT',
      computeAlternativeRoutes: true
    })
  });

  const data = await response.json();
  
  // Extract route numbers
  data.routes?.forEach(route => {
    route.legs?.forEach(leg => {
      leg.steps?.forEach(step => {
        if (step.transitDetails?.transitLine?.nameShort) {
          routes.add(step.transitDetails.transitLine.nameShort);
        }
      });
    });
  });
}

// Update database
await supabase
  .from('bus_stop_refs')
  .update({ bus_routes: Array.from(routes) })
  .eq('id', stop.id);
```

---

## ✅ **Advantages**

1. ✅ **Automated** - No manual data entry
2. ✅ **Accurate** - Google's official transit data
3. ✅ **Complete** - Gets all routes serving each stop
4. ✅ **Up-to-date** - Always current with Google's data
5. ✅ **One-time cost** - ~$80-160 for full extraction

---

## ⚠️ **Limitations**

1. **Cost** - Not free (but reasonable for one-time extraction)
2. **API Key Required** - Need Google Cloud account
3. **Rate Limits** - Need to throttle requests (10 per second max)
4. **Coverage** - Only works if Google has Malta transit data

---

## 🎯 **Recommendation**

**YES - Use Google Directions API to extract routes!**

This is the **best solution** because:
- ✅ Automated (no manual work)
- ✅ Accurate (official Google data)
- ✅ Reasonable cost (~$80-160 one-time)
- ✅ Can be refreshed monthly if needed

**Next Step:** Build the `extract-routes-from-google` Edge Function!

