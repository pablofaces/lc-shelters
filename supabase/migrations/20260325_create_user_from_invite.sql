-- Create user account directly from pending invitation
-- This bypasses the email registration flow and creates a working user immediately
-- Invite ID: db1ed0f2-99a4-47d4-b548-cd1c77e8468a

DO $$
DECLARE
  v_user_id UUID;
  v_invite_id UUID := 'db1ed0f2-99a4-47d4-b548-cd1c77e8468a';
  v_email TEXT := 'pabloschonwiesner@gmail.com';
  v_tenant_id UUID := 'a3c23290-62e5-4597-b6c5-1d10652ad77d';
  v_role TEXT := 'Executive_Secretary';
BEGIN
  -- Step 1: Create user in auth.users table
  INSERT INTO auth.users (
    instance_id,
    id,
    aud,
    role,
    email,
    encrypted_password,
    email_confirmed_at,
    raw_app_meta_data,
    raw_user_meta_data,
    created_at,
    updated_at,
    confirmation_token,
    email_change,
    email_change_token_new,
    recovery_token
  ) VALUES (
    '00000000-0000-0000-0000-000000000000',
    gen_random_uuid(),
    'authenticated',
    'authenticated',
    v_email,
    crypt('TempPassword123!', gen_salt('bf')),
    NOW(),
    '{"provider":"email","providers":["email"]}',
    '{"name":"Pablo Schonwiesner"}',
    NOW(),
    NOW(),
    '',
    '',
    '',
    ''
  )
  RETURNING id INTO v_user_id;

  RAISE NOTICE 'Created user with ID: %', v_user_id;

  -- Step 2: Create tenant_member record
  INSERT INTO tenant_members (
    user_id,
    tenant_id,
    role,
    active,
    created_at,
    updated_at
  ) VALUES (
    v_user_id,
    v_tenant_id,
    v_role,
    true,
    NOW(),
    NOW()
  );

  RAISE NOTICE 'Created tenant member for user: %', v_user_id;

  -- Step 3: Mark invitation as accepted
  UPDATE invites
  SET 
    email_status = 'accepted',
    email_sent_at = NOW()
  WHERE id = v_invite_id;

  RAISE NOTICE 'Marked invitation as accepted: %', v_invite_id;

  -- Step 4: Log activity
  INSERT INTO activity_log (
    action,
    entity_type,
    entity_id,
    user_id,
    changes,
    tenant_id
  ) VALUES (
    'user_registered',
    'user',
    v_user_id,
    v_user_id,
    jsonb_build_object(
      'email', v_email,
      'role', v_role,
      'via_invite', v_invite_id,
      'manual_creation', true
    ),
    v_tenant_id
  );

  RAISE NOTICE 'Logged user registration activity';

  -- Output summary
  RAISE NOTICE '========================================';
  RAISE NOTICE 'User account created successfully!';
  RAISE NOTICE 'Email: %', v_email;
  RAISE NOTICE 'Password: TempPassword123!';
  RAISE NOTICE 'Role: %', v_role;
  RAISE NOTICE 'Tenant: Sliema Local Council';
  RAISE NOTICE '========================================';
  RAISE NOTICE 'User should change password after first login';
  
END $$;
