-- =====================================================
-- OSM ENRICHMENT - VALIDATION QUERIES
-- =====================================================
-- Run these queries AFTER deploying DEPLOY-DATABASE.sql
-- to verify everything was created successfully
-- =====================================================

-- =====================================================
-- 1. CHECK TABLES EXIST (Should return 5 rows)
-- =====================================================
SELECT table_name, 
       (SELECT COUNT(*) FROM information_schema.columns WHERE table_name = t.table_name) as column_count
FROM information_schema.tables t
WHERE table_schema = 'public' 
  AND table_name IN (
    'osm_enrichment_data',
    'site_location_intelligence',
    'site_audience_profiles',
    'osm_job_queue',
    'api_integrations'
  )
ORDER BY table_name;

-- Expected: 5 rows
-- osm_enrichment_data (21 columns)
-- site_location_intelligence (36 columns)
-- site_audience_profiles (14 columns)
-- osm_job_queue (18 columns)
-- api_integrations (26 columns)

-- =====================================================
-- 2. CHECK VIEWS EXIST (Should return 2 rows)
-- =====================================================
SELECT table_name, view_definition IS NOT NULL as has_definition
FROM information_schema.views 
WHERE table_schema = 'public'
  AND table_name IN (
    'site_intelligence_summary',
    'programmatic_inventory'
  )
ORDER BY table_name;

-- Expected: 2 rows
-- site_intelligence_summary
-- programmatic_inventory

-- =====================================================
-- 3. CHECK INDEXES CREATED (Should return 20+ rows)
-- =====================================================
SELECT 
  schemaname,
  tablename,
  indexname,
  indexdef
FROM pg_indexes
WHERE schemaname = 'public'
  AND tablename IN (
    'osm_enrichment_data',
    'site_location_intelligence',
    'site_audience_profiles',
    'osm_job_queue',
    'api_integrations'
  )
ORDER BY tablename, indexname;

-- Expected: 20+ indexes across all tables

-- =====================================================
-- 4. CHECK RLS POLICIES (Should return 4 policies)
-- =====================================================
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('api_integrations', 'site_location_intelligence')
ORDER BY tablename, policyname;

-- Expected: 4 policies
-- api_integrations: 2 policies (Faces view + manage)
-- site_location_intelligence: 2 policies (Everyone view + Faces manage)

-- =====================================================
-- 5. VERIFY BUS STOP DATA (Should return 26)
-- =====================================================
SELECT COUNT(*) as total_bus_stops
FROM bus_stop_refs;

-- Expected: 26

-- =====================================================
-- 6. CHECK SEED DATA (Should return 2 integrations)
-- =====================================================
SELECT 
  integration_name,
  integration_type,
  status,
  base_url,
  rate_limit_per_minute,
  rate_limit_per_day
FROM api_integrations
ORDER BY integration_name;

-- Expected: 2 rows
-- openstreetmap (60/min, 10000/day)
-- tomtom (60/min, 5000/day)

-- =====================================================
-- 7. TEST VIEW QUERIES (Should return 26 rows)
-- =====================================================
SELECT COUNT(*) as sites_in_summary
FROM site_intelligence_summary;

-- Expected: 26 (all bus stops, even without intelligence data)

SELECT COUNT(*) as sites_with_intelligence
FROM site_intelligence_summary
WHERE walkability_score IS NOT NULL;

-- Expected: 0 (no enrichment data yet)

-- =====================================================
-- 8. CHECK FOREIGN KEY RELATIONSHIPS
-- =====================================================
SELECT
  tc.table_name,
  kcu.column_name,
  ccu.table_name AS foreign_table_name,
  ccu.column_name AS foreign_column_name
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
  ON tc.constraint_name = kcu.constraint_name
  AND tc.table_schema = kcu.table_schema
JOIN information_schema.constraint_column_usage AS ccu
  ON ccu.constraint_name = tc.constraint_name
  AND ccu.table_schema = tc.table_schema
WHERE tc.constraint_type = 'FOREIGN KEY'
  AND tc.table_schema = 'public'
  AND tc.table_name IN (
    'osm_enrichment_data',
    'site_location_intelligence',
    'site_audience_profiles',
    'osm_job_queue'
  )
ORDER BY tc.table_name, kcu.column_name;

-- Expected: All FKs reference bus_stop_refs(id)

-- =====================================================
-- 9. VERIFY TABLE IS EMPTY (Should return 0 for all)
-- =====================================================
SELECT 
  'osm_enrichment_data' as table_name,
  COUNT(*) as row_count
FROM osm_enrichment_data
UNION ALL
SELECT 
  'site_location_intelligence',
  COUNT(*)
FROM site_location_intelligence
UNION ALL
SELECT 
  'site_audience_profiles',
  COUNT(*)
FROM site_audience_profiles
UNION ALL
SELECT 
  'osm_job_queue',
  COUNT(*)
FROM osm_job_queue;

-- Expected: All 0 (fresh deployment)

-- =====================================================
-- 10. TEST INSERT PERMISSIONS (Should succeed for Faces)
-- =====================================================
-- This will only work if you're logged in as a Faces user
-- Comment out if testing as non-Faces user

-- INSERT INTO api_integrations (
--   integration_name,
--   integration_type,
--   status,
--   base_url
-- ) VALUES (
--   'test_integration',
--   'test',
--   'testing',
--   'https://test.example.com'
-- );

-- DELETE FROM api_integrations WHERE integration_name = 'test_integration';

-- =====================================================
-- ✅ VALIDATION COMPLETE
-- =====================================================
-- If all queries return expected results, deployment is successful!
-- 
-- Summary:
-- ✅ 5 tables created
-- ✅ 20+ indexes created
-- ✅ 2 views created
-- ✅ 4 RLS policies active
-- ✅ 2 integrations seeded
-- ✅ 26 bus stops available
-- ✅ Foreign keys reference bus_stop_refs
-- ✅ Ready for Phase 1 implementation!
