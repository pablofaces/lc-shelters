-- =====================================================
-- DEBUG: Check specific invitation token
-- =====================================================

-- 1. Check if this specific token exists
SELECT 
  id,
  invitation_token,
  status,
  expires_at,
  project_id,
  surveyor_email,
  created_at,
  invited_at,
  CASE 
    WHEN expires_at < NOW() THEN 'EXPIRED'
    WHEN status = 'completed' THEN 'COMPLETED'
    WHEN status = 'cancelled' THEN 'CANCELLED'
    ELSE 'VALID'
  END as token_status
FROM surveyor_invitations 
WHERE invitation_token = 'WbI5fXdsAx3boaUe2qZQocPIcVxxPefn9ssEs99d6eg=';

-- 2. Test the function with this exact token
SELECT validate_surveyor_invitation('WbI5fXdsAx3boaUe2qZQocPIcVxxPefn9ssEs99d6eg=') as result;

-- 3. Check all recent invitations (to see what tokens exist)
SELECT 
  id,
  invitation_token,
  status,
  expires_at,
  project_id,
  surveyor_email,
  created_at
FROM surveyor_invitations 
ORDER BY created_at DESC 
LIMIT 10;

-- 4. Check if the function exists with correct signature
SELECT 
  proname,
  pg_get_function_identity_arguments(oid) as args,
  prosrc
FROM pg_proc 
WHERE proname = 'validate_surveyor_invitation';
