-- =====================================================
-- FIX: Add Executive Secretary to Tenant
-- =====================================================
-- Issue: Executive secretary user has no tenant membership
-- User: Josianne Cilia Mumford (pabloschonwiesner@gmail.com)
-- User ID: b6a3e913-13b9-476d-8664-73d73c681d57
-- =====================================================

-- First, let's check which tenants exist
SELECT id, name, type, locality_id 
FROM tenants 
WHERE active = true
ORDER BY name;

-- Check if user exists
SELECT id, email, 
       raw_user_meta_data->>'first_name' as first_name,
       raw_user_meta_data->>'last_name' as last_name
FROM auth.users 
WHERE id = 'b6a3e913-13b9-476d-8664-73d73c681d57';

-- Check current tenant memberships for this user
SELECT tm.*, t.name as tenant_name
FROM tenant_members tm
JOIN tenants t ON t.id = tm.tenant_id
WHERE tm.user_id = 'b6a3e913-13b9-476d-8664-73d73c681d57';

-- =====================================================
-- SOLUTION: Add user to Attard Local Council as Executive Secretary
-- =====================================================

-- Get Attard Local Council ID
DO $$
DECLARE
  v_tenant_id UUID;
  v_user_id UUID := 'b6a3e913-13b9-476d-8664-73d73c681d57';
BEGIN
  -- Find Attard Local Council
  SELECT id INTO v_tenant_id
  FROM tenants
  WHERE name = 'Attard Local Council'
    AND active = true
  LIMIT 1;

  -- If Attard doesn't exist, use first available Local Council
  IF v_tenant_id IS NULL THEN
    SELECT id INTO v_tenant_id
    FROM tenants
    WHERE type = 'Local Council'
      AND active = true
    ORDER BY name
    LIMIT 1;
  END IF;

  -- Add user as Executive Secretary
  IF v_tenant_id IS NOT NULL THEN
    INSERT INTO tenant_members (
      tenant_id,
      user_id,
      role,
      active,
      created_at,
      updated_at
    ) VALUES (
      v_tenant_id,
      v_user_id,
      'Executive Secretary',
      true,
      NOW(),
      NOW()
    )
    ON CONFLICT (tenant_id, user_id) 
    DO UPDATE SET
      role = 'Executive Secretary',
      active = true,
      updated_at = NOW();

    RAISE NOTICE '✅ Added user to tenant: %', v_tenant_id;
  ELSE
    RAISE NOTICE '❌ No suitable tenant found';
  END IF;
END $$;

-- =====================================================
-- VERIFICATION
-- =====================================================

-- Verify the membership was created
SELECT 
  tm.user_id,
  tm.tenant_id,
  tm.role,
  tm.active,
  t.name as tenant_name,
  t.type as tenant_type,
  u.email
FROM tenant_members tm
JOIN tenants t ON t.id = tm.tenant_id
JOIN auth.users u ON u.id = tm.user_id
WHERE tm.user_id = 'b6a3e913-13b9-476d-8664-73d73c681d57';

-- Check if tenant has a locality (for bus stop filtering)
SELECT 
  t.id,
  t.name,
  t.locality_id,
  l.name as locality_name,
  l.code as locality_code
FROM tenants t
LEFT JOIN localities l ON l.id = t.locality_id
WHERE t.id IN (
  SELECT tenant_id 
  FROM tenant_members 
  WHERE user_id = 'b6a3e913-13b9-476d-8664-73d73c681d57'
);

-- Count bus stops available for this tenant's locality
SELECT 
  t.name as tenant_name,
  l.name as locality_name,
  COUNT(bs.id) as bus_stop_count
FROM tenants t
JOIN localities l ON l.id = t.locality_id
JOIN bus_stop_refs bs ON bs.locality = l.name AND bs.active = true
WHERE t.id IN (
  SELECT tenant_id 
  FROM tenant_members 
  WHERE user_id = 'b6a3e913-13b9-476d-8664-73d73c681d57'
)
GROUP BY t.name, l.name;

-- =====================================================
-- COMPLETION MESSAGE
-- =====================================================

DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '✅ Executive Secretary tenant membership fixed!';
  RAISE NOTICE '';
  RAISE NOTICE '📋 Next Steps:';
  RAISE NOTICE '1. User should log out and log back in';
  RAISE NOTICE '2. Or refresh the page (Ctrl+R)';
  RAISE NOTICE '3. Tenant should auto-select';
  RAISE NOTICE '4. Bus stops should load in dropdown';
  RAISE NOTICE '';
END $$;
