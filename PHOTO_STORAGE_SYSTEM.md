# 📸 CENTRALIZED PHOTO STORAGE SYSTEM

**Goal:** Single photos table for all images (Google Places, tenant uploads, surveyor photos)  
**Benefits:** Centralized management, versioning, metadata, easy queries  
**Status:** Ready to implement

---

## 🎯 **CURRENT SITUATION**

### **Photos Are Scattered:**
1. **Google Places photos** - URL stored in `bus_stop_refs.google_photo_url`
2. **Surveyor photos** - Files in Supabase Storage, referenced in `documents` table
3. **Tenant uploads** - Also in `documents` table
4. **Project photos** - Mixed locations

**Problems:**
- ❌ No centralized photo management
- ❌ Can't query all photos for a stop
- ❌ No photo versioning
- ❌ No metadata tracking
- ❌ Duplicate storage of Google URLs

---

## ✅ **PROPOSED SOLUTION**

### **Single `photos` Table:**

```sql
CREATE TABLE photos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Reference
  bus_stop_id UUID REFERENCES bus_stop_refs(id) ON DELETE CASCADE,
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
  
  -- Photo Source
  source_type TEXT NOT NULL CHECK (source_type IN (
    'google_places',
    'surveyor_upload',
    'tenant_upload',
    'system_import',
    'street_view',
    'drone',
    'manual'
  )),
  
  -- Storage
  storage_type TEXT NOT NULL CHECK (storage_type IN (
    'supabase_storage',  -- File in Supabase Storage
    'external_url',      -- Google Places, Street View, etc.
    'base64'             -- Embedded data (rare)
  )),
  
  storage_path TEXT,     -- Supabase Storage path or external URL
  storage_bucket TEXT,   -- Supabase bucket name (if applicable)
  
  -- Metadata
  filename TEXT,
  file_size BIGINT,      -- Bytes
  mime_type TEXT,        -- image/jpeg, image/png, etc.
  width INTEGER,         -- Pixels
  height INTEGER,        -- Pixels
  
  -- Photo Details
  caption TEXT,
  description TEXT,
  tags JSONB,            -- ['north_view', 'street_level', 'close_up']
  
  -- Directional (for surveyor photos)
  direction TEXT CHECK (direction IN ('north', 'south', 'east', 'west', 'aerial', 'street_level')),
  
  -- Attribution (for Google Places)
  attribution TEXT,
  attribution_url TEXT,
  
  -- Quality & Status
  quality_score NUMERIC(3,2),  -- 0.00 to 1.00
  is_primary BOOLEAN DEFAULT false,
  is_public BOOLEAN DEFAULT true,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'archived', 'deleted', 'pending')),
  
  -- Versioning
  version INTEGER DEFAULT 1,
  replaces_photo_id UUID REFERENCES photos(id),
  
  -- Audit
  uploaded_by UUID REFERENCES auth.users(id),
  uploaded_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_photos_bus_stop ON photos(bus_stop_id) WHERE status = 'active';
CREATE INDEX idx_photos_project ON photos(project_id) WHERE status = 'active';
CREATE INDEX idx_photos_source ON photos(source_type);
CREATE INDEX idx_photos_primary ON photos(bus_stop_id, is_primary) WHERE is_primary = true;
CREATE INDEX idx_photos_direction ON photos(bus_stop_id, direction) WHERE direction IS NOT NULL;

-- RLS Policies
ALTER TABLE photos ENABLE ROW LEVEL SECURITY;

-- Public photos viewable by all
CREATE POLICY "Public photos are viewable by everyone"
  ON photos FOR SELECT
  USING (is_public = true AND status = 'active');

-- Authenticated users can view all active photos
CREATE POLICY "Authenticated users can view all photos"
  ON photos FOR SELECT
  TO authenticated
  USING (status = 'active');

-- Users can upload photos for their tenant's projects
CREATE POLICY "Users can upload photos for their projects"
  ON photos FOR INSERT
  TO authenticated
  WITH CHECK (
    project_id IN (
      SELECT p.id FROM projects p
      JOIN tenant_members tm ON tm.tenant_id = p.tenant_id
      WHERE tm.user_id = auth.uid() AND tm.active = true
    )
  );

-- Users can update their own uploaded photos
CREATE POLICY "Users can update their own photos"
  ON photos FOR UPDATE
  TO authenticated
  USING (uploaded_by = auth.uid());
```

---

## 🔄 **MIGRATION STRATEGY**

### **Step 1: Create Photos Table**
Run the SQL above to create the table with all indexes and policies.

### **Step 2: Migrate Google Places Photos**
```sql
-- Insert Google Places photos into photos table
INSERT INTO photos (
  bus_stop_id,
  source_type,
  storage_type,
  storage_path,
  attribution,
  is_primary,
  is_public,
  status
)
SELECT 
  id as bus_stop_id,
  'google_places' as source_type,
  'external_url' as storage_type,
  google_photo_url as storage_path,
  google_photo_attribution as attribution,
  true as is_primary,  -- Google photo is primary if it's the only one
  true as is_public,
  'active' as status
FROM bus_stop_refs
WHERE google_photo_url IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM photos p 
    WHERE p.bus_stop_id = bus_stop_refs.id 
    AND p.source_type = 'google_places'
  );
```

### **Step 3: Migrate Surveyor Photos**
```sql
-- Insert surveyor photos from documents table
INSERT INTO photos (
  bus_stop_id,
  project_id,
  source_type,
  storage_type,
  storage_path,
  storage_bucket,
  filename,
  file_size,
  mime_type,
  tags,
  direction,
  uploaded_by,
  uploaded_at,
  is_public,
  status
)
SELECT 
  p.bus_stop_id,
  d.project_id,
  'surveyor_upload' as source_type,
  'supabase_storage' as storage_type,
  d.storage_path,
  d.storage_bucket,
  d.filename,
  d.file_size,
  d.mime_type,
  d.metadata as tags,
  d.metadata->>'direction' as direction,
  d.uploaded_by,
  d.created_at as uploaded_at,
  false as is_public,  -- Surveyor photos are private by default
  'active' as status
FROM documents d
JOIN projects p ON p.id = d.project_id
WHERE d.category = 'photos'
  AND d.mime_type LIKE 'image/%';
```

### **Step 4: Update Google Places Enrichment**
Modify the Edge Function to save photos to the `photos` table instead of just storing the URL.

---

## 🎯 **BENEFITS**

### **1. Centralized Management**
- All photos in one place
- Easy to query all photos for a stop
- Consistent metadata structure

### **2. Versioning**
- Track photo history
- Replace old photos with new ones
- Keep audit trail

### **3. Multiple Sources**
- Google Places
- Surveyor uploads
- Tenant uploads
- Street View
- Drone photos
- Manual uploads

### **4. Rich Metadata**
- Directional tags (north, south, east, west)
- Quality scores
- Attribution
- Captions and descriptions
- Custom tags

### **5. Primary Photo Selection**
- Mark best photo as primary
- Use for thumbnails and previews
- Easy to change primary photo

### **6. Access Control**
- Public photos (Google Places)
- Private photos (surveyor, tenant)
- RLS policies for security

---

## 📊 **USAGE EXAMPLES**

### **Get All Photos for a Stop**
```sql
SELECT * FROM photos
WHERE bus_stop_id = 'stop-uuid'
  AND status = 'active'
ORDER BY is_primary DESC, uploaded_at DESC;
```

### **Get Primary Photo**
```sql
SELECT * FROM photos
WHERE bus_stop_id = 'stop-uuid'
  AND is_primary = true
  AND status = 'active'
LIMIT 1;
```

### **Get Directional Photos**
```sql
SELECT * FROM photos
WHERE bus_stop_id = 'stop-uuid'
  AND direction IN ('north', 'south', 'east', 'west')
  AND status = 'active'
ORDER BY direction;
```

### **Get Photos by Source**
```sql
-- Google Places photos
SELECT * FROM photos
WHERE bus_stop_id = 'stop-uuid'
  AND source_type = 'google_places'
  AND status = 'active';

-- Surveyor photos
SELECT * FROM photos
WHERE project_id = 'project-uuid'
  AND source_type = 'surveyor_upload'
  AND status = 'active';
```

### **Photo Gallery for Stop**
```sql
SELECT 
  p.*,
  u.email as uploaded_by_email,
  COUNT(*) OVER (PARTITION BY p.bus_stop_id) as total_photos
FROM photos p
LEFT JOIN auth.users u ON u.id = p.uploaded_by
WHERE p.bus_stop_id = 'stop-uuid'
  AND p.status = 'active'
ORDER BY p.is_primary DESC, p.uploaded_at DESC;
```

---

## 🔧 **ENHANCED GOOGLE PLACES ENRICHMENT**

### **Update Edge Function to Save Photos:**

```typescript
// After getting Google Places data...

if (photoUrl) {
  // Save to photos table
  const { error: photoError } = await supabase
    .from('photos')
    .insert({
      bus_stop_id: site_id,
      source_type: 'google_places',
      storage_type: 'external_url',
      storage_path: photoUrl,
      attribution: photoAttribution,
      is_primary: true,  // Set as primary if no other photos exist
      is_public: true,
      status: 'active'
    });
  
  if (photoError) {
    console.error('Error saving photo:', photoError);
  }
}

// Still update bus_stop_refs for backward compatibility
await supabase
  .from('bus_stop_refs')
  .update({
    google_photo_url: photoUrl,
    google_photo_attribution: photoAttribution
  })
  .eq('id', site_id);
```

---

## 📱 **UI COMPONENTS**

### **Photo Gallery Component**
```typescript
interface PhotoGalleryProps {
  busStopId: string;
  showUpload?: boolean;
}

function PhotoGallery({ busStopId, showUpload }: PhotoGalleryProps) {
  const { data: photos } = useQuery({
    queryKey: ['photos', busStopId],
    queryFn: async () => {
      const { data } = await supabase
        .from('photos')
        .select('*')
        .eq('bus_stop_id', busStopId)
        .eq('status', 'active')
        .order('is_primary', { ascending: false })
        .order('uploaded_at', { ascending: false });
      return data;
    }
  });

  return (
    <div className="photo-gallery">
      {photos?.map(photo => (
        <PhotoCard key={photo.id} photo={photo} />
      ))}
      {showUpload && <PhotoUploadButton busStopId={busStopId} />}
    </div>
  );
}
```

---

## 🎯 **IMPLEMENTATION PLAN**

### **Phase 1: Create Table** (15 min)
- [ ] Run SQL migration to create `photos` table
- [ ] Create indexes
- [ ] Set up RLS policies

### **Phase 2: Migrate Existing Data** (15 min)
- [ ] Migrate Google Places photos
- [ ] Migrate surveyor photos from documents
- [ ] Verify data integrity

### **Phase 3: Update Google Places Enrichment** (30 min)
- [ ] Modify Edge Function to save to photos table
- [ ] Keep backward compatibility with bus_stop_refs
- [ ] Test with sample stops

### **Phase 4: Create UI Components** (1 hour)
- [ ] Photo gallery component
- [ ] Photo upload component
- [ ] Primary photo selector
- [ ] Directional photo viewer

### **Phase 5: Update Existing Features** (1 hour)
- [ ] Update bus stop detail page
- [ ] Update project detail page
- [ ] Update surveyor submission page
- [ ] Update impression calculation (if using photos)

**Total Time:** ~3 hours

---

## ✅ **SUCCESS CRITERIA**

- [ ] All Google Places photos in photos table
- [ ] All surveyor photos migrated
- [ ] New photos automatically saved to photos table
- [ ] Primary photo selection working
- [ ] Directional photos tagged correctly
- [ ] Photo gallery displaying correctly
- [ ] Upload functionality working
- [ ] RLS policies protecting private photos

---

## 🚀 **READY TO IMPLEMENT?**

**Next steps:**
1. Create photos table
2. Migrate existing Google Places photos
3. Update Google Places enrichment to use new table
4. Create UI components

**Time:** 3 hours  
**Impact:** HIGH - Centralized photo management  
**Risk:** LOW - Backward compatible

---

**Should I start implementing the photos table now?**
