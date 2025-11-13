# 📸 Google Places Photos - Current Status & Implementation Plan

**Date:** November 12, 2025, 10:05 AM  
**Status:** ⚠️ INCOMPLETE - Photos stored as external URLs, not downloaded

---

## 🔍 **CURRENT SITUATION**

### ✅ **What's Working:**
1. **Google Places API Integration** ✅
   - Edge Function: `google-places-enrich`
   - Searches for bus stops by name
   - Finds matching Google Places
   - Extracts place data (ratings, reviews, POIs)

2. **Photo Reference Storage** ✅
   - Photos stored in `photos` table
   - Source: `google_places`
   - Storage type: `external_url`
   - Includes attribution

3. **Photo URLs Generated** ✅
   - Format: `https://maps.googleapis.com/maps/api/place/photo?maxwidth=800&photo_reference={ref}&key={key}`
   - Contains API key in URL
   - Links directly to Google's servers

### ❌ **What's MISSING:**
1. **Photos NOT Downloaded** ❌
   - Currently stored as external URLs
   - Each page load hits Google API
   - API key exposed in URLs
   - No local storage

2. **No Name Matching Verification** ❌
   - Function searches by name
   - No validation that found place matches bus stop
   - May return wrong location

3. **No Latest Photo Selection** ❌
   - Takes first photo from array
   - Not necessarily the most recent
   - No photo date tracking

---

## 📊 **DATABASE CURRENT STATE**

### **Photos Table:**
```sql
source_type: 'google_places'
storage_type: 'external_url'  ← PROBLEM: Should be 'supabase_storage'
storage_path: 'https://maps.googleapis.com/...'  ← PROBLEM: Should be 'bus-stop-photos/{id}.jpg'
```

### **Sample Data:**
- 1,052 total photos
- All are `external_url` type
- All link to Google API
- API key visible in every URL

---

## 🎯 **WHAT WE AGREED TO DO**

### **Original Agreement:**
1. ✅ Match bus stop name with Google Places name
2. ❌ Download the LAST (most recent) photo
3. ❌ Store in Supabase Storage bucket
4. ❌ Update `photos` table with local path
5. ❌ Remove external URL dependency

---

## 🚀 **IMPLEMENTATION PLAN**

### **Phase 1: Name Matching Verification** (1-2 hours)

**Goal:** Ensure we're getting the correct Google Place

**Tasks:**
1. Add name similarity scoring
2. Log discrepancies (bus stop name vs Google name)
3. Flag stops needing manual review
4. Add confidence score to photos table

**Implementation:**
```typescript
// Calculate name similarity
function calculateSimilarity(name1: string, name2: string): number {
  // Levenshtein distance or fuzzy matching
  // Return 0-100 score
}

// Validate match
const similarity = calculateSimilarity(stop_name, busStopPlace.name)
if (similarity < 70) {
  console.warn(`⚠️ Name mismatch: "${stop_name}" vs "${busStopPlace.name}" (${similarity}% match)`)
  // Flag for review
}
```

---

### **Phase 2: Photo Download System** (2-3 hours)

**Goal:** Download photos from Google and store in Supabase

**Tasks:**
1. Create Supabase Storage bucket: `bus-stop-photos`
2. Add photo download function
3. Upload to Supabase Storage
4. Update `photos` table with local path
5. Delete external URL reference

**Implementation:**

#### **2.1: Create Storage Bucket**
```sql
-- In Supabase Dashboard → Storage
-- Create bucket: bus-stop-photos
-- Public: Yes
-- File size limit: 5MB
-- Allowed MIME types: image/jpeg, image/png, image/webp
```

#### **2.2: Add Download Function to Edge Function**
```typescript
// Add to google-places-enrich/index.ts

async function downloadAndStorePhoto(
  photoUrl: string,
  busStopId: string,
  supabase: any
): Promise<string | null> {
  try {
    console.log('Downloading photo from Google...')
    
    // Download photo
    const response = await fetch(photoUrl)
    if (!response.ok) {
      throw new Error(`Failed to download photo: ${response.status}`)
    }
    
    const imageBlob = await response.blob()
    const imageBuffer = await imageBlob.arrayBuffer()
    
    // Generate filename
    const timestamp = Date.now()
    const filename = `${busStopId}_${timestamp}.jpg`
    const storagePath = `bus-stop-photos/${filename}`
    
    // Upload to Supabase Storage
    const { data: uploadData, error: uploadError } = await supabase
      .storage
      .from('bus-stop-photos')
      .upload(storagePath, imageBuffer, {
        contentType: 'image/jpeg',
        upsert: false
      })
    
    if (uploadError) {
      console.error('Upload error:', uploadError)
      return null
    }
    
    console.log(`✓ Photo uploaded: ${storagePath}`)
    return storagePath
    
  } catch (error) {
    console.error('Error downloading/storing photo:', error)
    return null
  }
}
```

#### **2.3: Update Photo Storage Logic**
```typescript
// Replace lines 430-452 in google-places-enrich/index.ts

if (photoUrl) {
  console.log('Downloading and storing photo...')
  
  // Download and store photo
  const storagePath = await downloadAndStorePhoto(photoUrl, site_id, supabase)
  
  if (storagePath) {
    // Save to photos table with local storage path
    const { error: photoError } = await supabase
      .from('photos')
      .insert({
        bus_stop_id: site_id,
        source_type: 'google_places',
        storage_type: 'supabase_storage',  // ← Changed
        storage_path: storagePath,          // ← Local path
        attribution: photoAttribution,
        is_primary: true,
        is_public: true,
        status: 'active',
        name_match_confidence: nameSimilarity  // ← New field
      })
    
    if (photoError) {
      console.error('Error saving photo to photos table:', photoError)
    } else {
      console.log('✓ Photo metadata saved to database')
    }
  }
}
```

---

### **Phase 3: Latest Photo Selection** (1 hour)

**Goal:** Get the most recent photo, not just the first one

**Tasks:**
1. Check if photos have date metadata
2. Sort by date if available
3. Fall back to first photo if no dates
4. Document photo selection logic

**Implementation:**
```typescript
// Update photo selection logic (line 208-220)

if (busStopPlace.photos && busStopPlace.photos.length > 0) {
  // Try to find the most recent photo
  let selectedPhoto = busStopPlace.photos[0]
  
  // Check if photos have date information
  const photosWithDates = busStopPlace.photos.filter(p => p.time)
  
  if (photosWithDates.length > 0) {
    // Sort by date (newest first)
    photosWithDates.sort((a, b) => b.time - a.time)
    selectedPhoto = photosWithDates[0]
    console.log(`Selected most recent photo from ${new Date(selectedPhoto.time * 1000).toLocaleDateString()}`)
  } else {
    console.log('No date metadata available, using first photo')
  }
  
  // Construct photo URL
  photoUrl = `https://maps.googleapis.com/maps/api/place/photo?maxwidth=800&photo_reference=${selectedPhoto.photo_reference}&key=${googleApiKey}`
  
  // Get attribution
  if (selectedPhoto.html_attributions && selectedPhoto.html_attributions.length > 0) {
    photoAttribution = selectedPhoto.html_attributions[0]
  }
}
```

---

### **Phase 4: Migration Script** (1-2 hours)

**Goal:** Migrate existing 1,052 external URLs to local storage

**Tasks:**
1. Create migration Edge Function
2. Process existing photos in batches
3. Download and re-upload to Supabase
4. Update database records
5. Verify migration success

**Implementation:**

#### **4.1: Create Migration Edge Function**
```typescript
// supabase/functions/migrate-google-photos/index.ts

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const BATCH_SIZE = 10 // Process 10 photos at a time
const RATE_LIMIT_MS = 1000 // 1 second between photos

serve(async (req) => {
  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseKey)

    // Get photos with external URLs
    const { data: photos, error } = await supabase
      .from('photos')
      .select('*')
      .eq('storage_type', 'external_url')
      .eq('source_type', 'google_places')
      .limit(BATCH_SIZE)

    if (error || !photos || photos.length === 0) {
      return new Response(JSON.stringify({
        success: true,
        message: 'No photos to migrate',
        processed: 0
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      })
    }

    console.log(`Migrating ${photos.length} photos...`)

    let processed = 0
    let errors = 0

    for (const photo of photos) {
      try {
        // Download from Google
        const response = await fetch(photo.storage_path)
        if (!response.ok) {
          throw new Error(`Failed to download: ${response.status}`)
        }

        const imageBlob = await response.blob()
        const imageBuffer = await imageBlob.arrayBuffer()

        // Upload to Supabase Storage
        const filename = `${photo.bus_stop_id}_${Date.now()}.jpg`
        const storagePath = `bus-stop-photos/${filename}`

        const { error: uploadError } = await supabase
          .storage
          .from('bus-stop-photos')
          .upload(storagePath, imageBuffer, {
            contentType: 'image/jpeg',
            upsert: false
          })

        if (uploadError) {
          throw uploadError
        }

        // Update database
        const { error: updateError } = await supabase
          .from('photos')
          .update({
            storage_type: 'supabase_storage',
            storage_path: storagePath,
            migrated_at: new Date().toISOString()
          })
          .eq('id', photo.id)

        if (updateError) {
          throw updateError
        }

        console.log(`✓ Migrated photo ${photo.id}`)
        processed++

        // Rate limiting
        await new Promise(resolve => setTimeout(resolve, RATE_LIMIT_MS))

      } catch (error) {
        console.error(`✗ Error migrating photo ${photo.id}:`, error)
        errors++
      }
    }

    return new Response(JSON.stringify({
      success: true,
      processed,
      errors,
      total: photos.length,
      remaining: 1052 - processed
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    })

  } catch (error) {
    console.error('Migration error:', error)
    return new Response(JSON.stringify({
      error: error.message
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    })
  }
})
```

#### **4.2: Schedule Migration Cron**
```sql
-- Run migration every 5 minutes until complete
SELECT cron.schedule(
  'migrate-google-photos',
  '*/5 * * * *',
  $$SELECT net.http_post(
    url := 'https://dmejdxjbvzltxwrafdub.supabase.co/functions/v1/migrate-google-photos',
    headers := '{"Content-Type": "application/json", "Authorization": "Bearer {ANON_KEY}"}'::jsonb,
    body := '{}'::jsonb
  ) AS request_id$$
);
```

---

### **Phase 5: Update UI Components** (30 minutes)

**Goal:** Display photos from Supabase Storage

**Tasks:**
1. Update `BusStopPhotoGallery` component
2. Generate signed URLs for private photos
3. Add fallback for missing photos
4. Update photo loading logic

**Implementation:**
```typescript
// src/components/bus-stop/BusStopPhotoGallery.tsx

const getPhotoUrl = (photo: BusStopPhoto): string => {
  if (photo.storage_type === 'supabase_storage') {
    // Get public URL from Supabase Storage
    const { data } = supabase
      .storage
      .from('bus-stop-photos')
      .getPublicUrl(photo.storage_path)
    
    return data.publicUrl
  } else if (photo.storage_type === 'external_url') {
    // Fallback for unmigrated photos
    return photo.storage_path
  }
  
  return '/placeholder-image.jpg'
}
```

---

## 📋 **DATABASE SCHEMA UPDATES**

### **Add Migration Tracking:**
```sql
-- Add columns to photos table
ALTER TABLE photos
ADD COLUMN IF NOT EXISTS name_match_confidence INTEGER,
ADD COLUMN IF NOT EXISTS photo_date TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS migrated_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS migration_status VARCHAR(20) DEFAULT 'pending';

-- Create index for migration queries
CREATE INDEX IF NOT EXISTS idx_photos_migration_status 
ON photos(migration_status, storage_type) 
WHERE source_type = 'google_places';
```

---

## ⏱️ **TIMELINE & EFFORT**

| Phase | Task | Time | Priority |
|-------|------|------|----------|
| 1 | Name Matching | 1-2 hours | HIGH |
| 2 | Photo Download | 2-3 hours | HIGH |
| 3 | Latest Photo | 1 hour | MEDIUM |
| 4 | Migration | 1-2 hours | HIGH |
| 5 | UI Updates | 30 min | MEDIUM |

**Total Effort:** 5.5 - 8.5 hours  
**Timeline:** 1-2 days

---

## 🎯 **BENEFITS OF COMPLETION**

### **Performance:**
- ✅ No external API calls on page load
- ✅ Faster image loading (CDN)
- ✅ Reduced latency

### **Security:**
- ✅ API key not exposed in URLs
- ✅ Control over photo access
- ✅ Can implement private photos

### **Reliability:**
- ✅ No dependency on Google API availability
- ✅ Photos persist even if Google removes them
- ✅ Backup and version control

### **Cost:**
- ✅ No Google API photo requests
- ✅ Reduced API quota usage
- ✅ Supabase storage is cheap

---

## 🚦 **CURRENT STATUS SUMMARY**

**Completion:** 30%

✅ **Completed:**
- Google Places API integration
- Photo reference extraction
- Basic photo storage (external URLs)

❌ **Missing:**
- Name matching verification
- Photo download functionality
- Supabase Storage integration
- Migration of existing photos
- Latest photo selection logic

---

## 💡 **RECOMMENDATION**

**Start with Phase 2 (Photo Download)** because:
1. Most critical functionality
2. Fixes security issue (exposed API key)
3. Improves performance immediately
4. Enables migration of existing photos

**Then do Phase 4 (Migration)** to:
- Fix existing 1,052 photos
- Remove external URL dependency
- Complete the system

**Timeline:** Can be done in 1-2 days of focused work

---

## ❓ **DECISION NEEDED**

**Should we proceed with implementation?**

**Option A:** Full implementation (Phases 1-5)
- Time: 1-2 days
- Result: Complete system

**Option B:** Critical only (Phases 2 & 4)
- Time: 4-5 hours
- Result: Photos downloaded and stored

**Option C:** Defer for now
- Keep current external URL system
- Implement later when needed

**What would you like to do?** 🚀

