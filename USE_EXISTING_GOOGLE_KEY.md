# ✅ Use Your Existing Google API Key

**Good news:** You already have a Google API key configured! 🎉

---

## 🔍 **What I Found:**

You're already using Google API keys for:
- ✅ Google Places API (in Supabase Edge Functions)
- ✅ Nightly enrichment
- ✅ Route extraction

**Same key works for Routes API!** ✅

---

## 📋 **What You Need to Do:**

### **Option 1: Get Key from Supabase (Easiest)**

1. **Go to Supabase Dashboard:**
   ```
   https://supabase.com/dashboard/project/dmejdxjbvzltxwrafdub/settings/functions
   ```

2. **Find the environment variable:**
   - Look for: `GOOGLE_PLACES_API_KEY` or `GOOGLE_MAPS_API_KEY`
   - Copy the value

3. **Add to local `.env` file:**
   ```bash
   # Add this line to your .env file:
   GOOGLE_MAPS_API_KEY=your_existing_key_here
   ```

### **Option 2: Check Google Cloud Console**

1. **Go to:**
   ```
   https://console.cloud.google.com/apis/credentials
   ```

2. **Find your existing API key**
   - Should be listed under "API Keys"
   - Copy it

3. **Add to `.env` file**

---

## ✅ **Just Need to Enable Routes API:**

Your existing key just needs one more API enabled:

1. **Go to:**
   ```
   https://console.cloud.google.com/apis/library
   ```

2. **Search:** "Routes API"

3. **Click:** Enable

**That's it!** Your existing key will now work for traffic measurement too! ✅

---

## 🎯 **Quick Test:**

Once you add the key to `.env`:

```bash
# Add to .env file:
GOOGLE_MAPS_API_KEY=your_existing_key_here

# Test it:
npx tsx scripts/measure-traffic-pilot.ts
```

**Expected cost:** $0.015 (less than 2 cents!)

---

## 💡 **Why Same Key Works:**

Google Maps Platform uses **one API key** for all services:
- ✅ Places API (you're using)
- ✅ Routes API (need to enable)
- ✅ Directions API (alternative)
- ✅ Geocoding API
- ✅ Maps JavaScript API
- ✅ etc.

**Just enable the APIs you need, use the same key!**

---

## 🎉 **Summary:**

**You already have everything you need!**

Just:
1. Copy your existing Google API key from Supabase
2. Add to local `.env` file
3. Enable Routes API in Google Cloud Console
4. Run the pilot!

**No new key needed!** ✅

