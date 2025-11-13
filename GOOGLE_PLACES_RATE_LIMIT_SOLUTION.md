# Google Places Photo Rate Limit - Solutions

## Problem
Google Places API has strict rate limits on photo requests:
- **429 Too Many Requests** error when loading photos
- Happens when multiple bus stops are viewed in quick succession
- Each photo URL request counts against the quota

## Current Status
✅ **Error Handling Implemented**
- Photos gracefully fail with user-friendly message
- Shows "Photo temporarily unavailable - Google rate limit reached"
- Beautiful gradient fallback background

## Recommended Solutions

### Option 1: Photo Caching (Recommended) ⭐
**Store photos in Supabase Storage instead of hotlinking**

**Benefits:**
- ✅ No rate limits
- ✅ Faster loading
- ✅ Always available
- ✅ Lower costs

**Implementation:**
1. When enriching with Google Places, download the photo
2. Upload to Supabase Storage bucket
3. Store Supabase URL in `google_photo_url` field
4. Photos load from your own storage

**Estimated Time:** 2-3 hours

**Code Changes:**
- Update `google-places-enrich` Edge Function
- Add photo download and upload logic
- Store Supabase Storage URL instead of Google URL

### Option 2: Lazy Loading
**Only load photos when user scrolls to them**

**Benefits:**
- ✅ Reduces initial requests
- ✅ Better performance
- ⚠️ Still hits rate limits eventually

**Implementation:**
- Add `loading="lazy"` to img tags (already done)
- Use Intersection Observer for more control

### Option 3: Remove Photos from List View
**Only show photos on detail page**

**Benefits:**
- ✅ Drastically reduces requests
- ✅ Simple to implement
- ⚠️ Less visual appeal on list page

**Status:** Already implemented (photos removed from BusStops.tsx)

### Option 4: Increase Google Quota
**Pay for higher limits**

**Costs:**
- $7 per 1,000 photo requests
- Not sustainable for 2,000 bus stops

**Not Recommended:** Too expensive

## Current Mitigation
✅ Photos removed from bus stops list page
✅ Only shown on detail page
✅ Graceful error handling with fallback
✅ User-friendly error message

## Best Long-Term Solution
**Implement Option 1 (Photo Caching)** - Store photos in Supabase Storage

This eliminates:
- ❌ Rate limits
- ❌ External dependencies
- ❌ Slow loading
- ❌ 429 errors

And provides:
- ✅ Full control
- ✅ Fast loading
- ✅ Reliable availability
- ✅ Cost savings

## Next Steps
1. Create Supabase Storage bucket: `bus-stop-photos`
2. Update `google-places-enrich` Edge Function to:
   - Download photo from Google URL
   - Upload to Supabase Storage
   - Return Supabase URL
3. Update `google_photo_url` field to store Supabase URL
4. Photos will load from your own storage (no rate limits!)

**Estimated Implementation:** 2-3 hours
**Priority:** Medium (current fallback works, but caching is better)
