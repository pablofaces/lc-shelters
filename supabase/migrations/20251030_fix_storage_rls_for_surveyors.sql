-- =====================================================
-- FIX STORAGE RLS FOR SURVEYOR UPLOADS
-- =====================================================
-- Allow surveyors (unauthenticated users) to upload survey files
-- to the project-documents bucket

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Allow surveyor uploads" ON storage.objects;
DROP POLICY IF EXISTS "Allow public surveyor uploads" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated uploads" ON storage.objects;
DROP POLICY IF EXISTS "Allow public read access" ON storage.objects;

-- Policy 1: Allow authenticated users to upload to their tenant's projects
CREATE POLICY "Allow authenticated uploads"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'project-documents' AND
  (storage.foldername(name))[1] IN (
    SELECT p.id::text 
    FROM projects p
    INNER JOIN tenant_members tm ON tm.tenant_id = p.tenant_id
    WHERE tm.user_id = auth.uid()
  )
);

-- Policy 2: Allow PUBLIC (unauthenticated) uploads to survey folders
-- This allows surveyors to upload without authentication
CREATE POLICY "Allow public surveyor uploads"
ON storage.objects
FOR INSERT
TO public
WITH CHECK (
  bucket_id = 'project-documents' AND
  (storage.foldername(name))[2] = 'survey'
);

-- Policy 3: Allow authenticated users to read their tenant's documents
CREATE POLICY "Allow authenticated read"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'project-documents' AND
  (storage.foldername(name))[1] IN (
    SELECT p.id::text 
    FROM projects p
    INNER JOIN tenant_members tm ON tm.tenant_id = p.tenant_id
    WHERE tm.user_id = auth.uid()
  )
);

-- Policy 4: Allow public read access to survey documents
-- This allows surveyors to view uploaded files
CREATE POLICY "Allow public read for surveys"
ON storage.objects
FOR SELECT
TO public
USING (
  bucket_id = 'project-documents' AND
  (storage.foldername(name))[2] = 'survey'
);

-- Policy 5: Allow authenticated users to update their tenant's documents
CREATE POLICY "Allow authenticated update"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
  bucket_id = 'project-documents' AND
  (storage.foldername(name))[1] IN (
    SELECT p.id::text 
    FROM projects p
    INNER JOIN tenant_members tm ON tm.tenant_id = p.tenant_id
    WHERE tm.user_id = auth.uid()
  )
);

-- Policy 6: Allow authenticated users to delete their tenant's documents
CREATE POLICY "Allow authenticated delete"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'project-documents' AND
  (storage.foldername(name))[1] IN (
    SELECT p.id::text 
    FROM projects p
    INNER JOIN tenant_members tm ON tm.tenant_id = p.tenant_id
    WHERE tm.user_id = auth.uid()
  )
);

-- =====================================================
-- VERIFICATION
-- =====================================================
-- Check that policies are created
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies 
WHERE tablename = 'objects' 
  AND schemaname = 'storage'
ORDER BY policyname;
