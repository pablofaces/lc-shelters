# Storage Upload Debug Guide

## Current Status
- ✅ Storage policies are correctly configured
- ✅ User has correct role (Executive_Secretary)
- ✅ User is member of project's tenant
- ✅ Policy logic test passes

## Test Upload Now

1. **Try uploading a document again**
2. **Check browser console for these logs:**
   ```
   📁 StorageService.uploadFile called with: {...}
   🔗 Generated file path: ...
   📂 Folder structure breakdown: {...}
   ⬆️ Starting Supabase storage upload...
   ```

3. **Expected folder structure:**
   - folder0_tenantId: `550e8400-e29b-41d4-a716-446655440002`
   - folder1_projectId: `b52dcd8c-11be-47d3-827d-18e57134ec35`
   - folder2_category: `enemalta_precheck` (or other category)
   - folder3_filename: `timestamp_filename.xlsx`

## If Still Failing

The policies check `(storage.foldername(name))[2]` which should be the project ID.

**Possible issues:**
1. Supabase client not authenticated properly
2. Cache not cleared in browser
3. Need to wait a few seconds for policy propagation

**Try these:**
1. Hard refresh browser (Ctrl+Shift+R)
2. Clear browser cache
3. Wait 30 seconds and try again
4. Check if you're logged in (check auth token in browser DevTools > Application > Local Storage)

## Policy Details

Current policies on `storage.objects`:
- `Allow uploads for project tenant members` (INSERT, authenticated)
- `Allow reads for project tenant members` (SELECT, authenticated)
- `Allow updates for project tenant members` (UPDATE, authenticated)
- `Allow deletes for project tenant admins or uploaders` (DELETE, authenticated)
- `Allow public surveyor uploads` (INSERT, public) - for survey folder only
- `Allow public read for surveys` (SELECT, public) - for survey folder only

All policies check that:
1. bucket_id = 'project-documents'
2. User is active member of tenant that owns the project
3. User has appropriate role
