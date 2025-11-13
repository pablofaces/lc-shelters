# 🔑 Google Maps API Key Setup Guide

**Required For:** Traffic measurement pilot  
**Cost:** FREE (within free tier limits)  
**Time:** 5-10 minutes

---

## 🎯 **What You Need:**

**Google Routes API** (formerly Directions API)
- Used to measure actual travel time between two points
- Provides real-time traffic data
- Free tier: First $200/month free

---

## 📋 **Step-by-Step Setup:**

### **Step 1: Go to Google Cloud Console**
```
URL: https://console.cloud.google.com/
```

### **Step 2: Create Project (if needed)**
```
1. Click "Select a project" at top
2. Click "New Project"
3. Name: "Pure Beginning Place Traffic"
4. Click "Create"
```

### **Step 3: Enable Routes API**
```
1. Go to: APIs & Services > Library
2. Search: "Routes API"
3. Click on "Routes API"
4. Click "Enable"

Note: This is the NEW Routes API (v2)
      The old Directions API also works but Routes API is recommended
```

### **Step 4: Create API Key**
```
1. Go to: APIs & Services > Credentials
2. Click "Create Credentials"
3. Select "API Key"
4. Copy the key (starts with "AIza...")
5. Click "Restrict Key" (recommended)
```

### **Step 5: Restrict API Key (Security)**
```
1. Under "API restrictions":
   - Select "Restrict key"
   - Check "Routes API"
   
2. Under "Application restrictions" (optional but recommended):
   - Select "IP addresses"
   - Add your server IP
   
3. Click "Save"
```

### **Step 6: Add to Environment Variables**

**Windows (PowerShell):**
```powershell
# Temporary (current session only)
$env:GOOGLE_MAPS_API_KEY="your_api_key_here"

# Permanent (add to .env file)
echo "GOOGLE_MAPS_API_KEY=your_api_key_here" >> .env
```

**Or add to `.env` file:**
```bash
# .env file
GOOGLE_MAPS_API_KEY=AIzaSyD...your_key_here
```

---

## 💰 **Cost Breakdown:**

### **Routes API Pricing:**
```
$5.00 per 1,000 requests
Free tier: $200/month credit = 40,000 requests/month FREE

Our usage:
  Pilot test: 3 requests = $0.015 (less than 2 cents)
  Calibration (50 streets): 1,050 requests = $5.25
  Monthly validation: 1,680 requests = $8.40
  
Total Year 1: ~$91 (well within free tier!)
```

### **Free Tier Details:**
```
Google Cloud Free Tier:
  - $300 credit for 90 days (new accounts)
  - $200/month ongoing credit for Maps APIs
  - No credit card required for trial
  
Our needs: ~$91/year
Free tier: $2,400/year ($200/month × 12)

Result: 100% FREE! ✅
```

---

## ✅ **Verify Setup:**

### **Test API Key:**
```bash
# Test with curl
curl -X POST \
  'https://routes.googleapis.com/directions/v2:computeRoutes' \
  -H 'Content-Type: application/json' \
  -H 'X-Goog-Api-Key: YOUR_API_KEY' \
  -H 'X-Goog-FieldMask: routes.duration,routes.distanceMeters' \
  -d '{
    "origin": {
      "location": {
        "latLng": {
          "latitude": 35.9088321,
          "longitude": 14.5046414
        }
      }
    },
    "destination": {
      "location": {
        "latLng": {
          "latitude": 35.9096013,
          "longitude": 14.5009793
        }
      }
    },
    "travelMode": "DRIVE"
  }'
```

**Expected Response:**
```json
{
  "routes": [{
    "distanceMeters": 341,
    "duration": "85s"
  }]
}
```

---

## 🚀 **Run the Pilot:**

Once API key is set:

```bash
# Make sure .env is loaded
npx tsx scripts/measure-traffic-pilot.ts
```

**Expected Output:**
```
🚀 TRAFFIC MEASUREMENT PILOT - AGATA STREET
================================================================================

📍 Measurement Segment:
   From: Ferries 1 (35.9088321, 14.5046414)
   To: Agata (35.9096013, 14.5009793)
   Estimated distance: ~340 meters

📊 Building daily traffic pattern for Agata...

Measurement 1/3:
📍 Measuring traffic on Agata...
   ✅ Distance: 341m
   ✅ Duration: 85s
   ✅ Speed: 14.4 km/h (limit: 30 km/h)
   ✅ Congestion: 52%
   ✅ Vehicles in segment: 23
   📈 Vehicles/hour: 974

✅ PILOT COMPLETE!
```

---

## 🔒 **Security Best Practices:**

### **1. Restrict API Key:**
```
✅ Enable only Routes API
✅ Add IP restrictions (if possible)
✅ Set application restrictions
✅ Monitor usage regularly
```

### **2. Keep Key Secret:**
```
✅ Never commit to Git
✅ Use .env file
✅ Add .env to .gitignore
✅ Don't share in screenshots
```

### **3. Monitor Usage:**
```
Check: Google Cloud Console > APIs & Services > Dashboard
Watch: Daily requests
Alert: If approaching limits
```

---

## 🐛 **Troubleshooting:**

### **Error: "API key not valid"**
```
Solution:
1. Check key is copied correctly
2. Verify Routes API is enabled
3. Wait 5 minutes for activation
4. Check API restrictions
```

### **Error: "This API project is not authorized"**
```
Solution:
1. Enable Routes API in console
2. Wait 5 minutes
3. Try again
```

### **Error: "PERMISSION_DENIED"**
```
Solution:
1. Check API key restrictions
2. Verify IP address (if restricted)
3. Enable billing (if needed)
```

### **Error: "RESOURCE_EXHAUSTED"**
```
Solution:
1. Check quota limits
2. Enable billing (for more quota)
3. Reduce request frequency
```

---

## 📊 **Usage Monitoring:**

### **Check Usage:**
```
1. Go to: Google Cloud Console
2. Navigate to: APIs & Services > Dashboard
3. Select: Routes API
4. View: Requests, Errors, Latency

Monitor:
  - Daily requests
  - Error rate
  - Cost (should be $0 with free tier)
```

### **Set Budget Alerts:**
```
1. Go to: Billing > Budgets & alerts
2. Click: Create Budget
3. Set: $10/month (safety net)
4. Add: Email alert at 50%, 90%, 100%
```

---

## 🎯 **Summary:**

### **What You Need:**
```
1. Google Cloud account (free)
2. Routes API enabled (free)
3. API key created (free)
4. Key added to .env file
```

### **Cost:**
```
Free tier: $200/month credit
Our usage: ~$7.50/month
Result: 100% FREE ✅
```

### **Time:**
```
Setup: 5-10 minutes
Test: 1 minute
Run pilot: 3-5 minutes
Total: ~15 minutes
```

---

## 🚀 **Ready to Go!**

Once you have the API key:

```bash
# Add to .env
echo "GOOGLE_MAPS_API_KEY=your_key_here" >> .env

# Run pilot
npx tsx scripts/measure-traffic-pilot.ts

# Expected cost: $0.015 (less than 2 cents!)
```

**That's it!** 🎯

