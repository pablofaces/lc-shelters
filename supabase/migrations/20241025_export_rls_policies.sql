-- =====================================================
-- RLS POLICY EXPORT AND VERIFICATION
-- Query to export existing RLS policies from database
-- Run this against your Supabase database to export policies
-- =====================================================

-- Query to check if RLS is enabled on core tables
SELECT 
  schemaname,
  tablename,
  rowsecurity as rls_enabled
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN (
    'projects',
    'tenant_members', 
    'application_authorizations',
    'documents',
    'project_comments',
    'tenants',
    'bus_stop_refs',
    'shelters'
  )
ORDER BY tablename;

-- Query to export all RLS policies for core tables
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
WHERE schemaname = 'public'
  AND tablename IN (
    'projects',
    'tenant_members',
    'application_authorizations', 
    'documents',
    'project_comments',
    'tenants',
    'bus_stop_refs',
    'shelters'
  )
ORDER BY tablename, policyname;

-- =====================================================
-- INSTRUCTIONS:
-- =====================================================
-- 1. Run these queries in Supabase SQL Editor
-- 2. Export results
-- 3. Use results to create proper RLS migration
-- 4. Test migration in staging environment
-- 5. Apply to production
-- =====================================================
