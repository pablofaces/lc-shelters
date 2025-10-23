-- Create a function to grant master admin access
-- Call this function from the Supabase SQL Editor while logged in

CREATE OR REPLACE FUNCTION public.grant_master_admin()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  current_user_id uuid := auth.uid();
  tenant_record RECORD;
  granted_count integer := 0;
BEGIN
  IF current_user_id IS NULL THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'No authenticated user found. Please run this while logged in.'
    );
  END IF;

  -- Loop through all active tenants and grant Owner role
  FOR tenant_record IN SELECT id FROM tenants WHERE active = true
  LOOP
    INSERT INTO tenant_members (tenant_id, user_id, role, active)
    VALUES (tenant_record.id, current_user_id, 'Owner', true)
    ON CONFLICT (tenant_id, user_id) 
    DO UPDATE SET 
      role = 'Owner',
      active = true;
    
    granted_count := granted_count + 1;
  END LOOP;

  RETURN jsonb_build_object(
    'success', true,
    'message', format('Master admin access granted to user %s on %s tenants', current_user_id, granted_count),
    'user_id', current_user_id,
    'tenants_count', granted_count
  );
END $$;