-- Create user account directly from invitation
-- Invite ID: db1ed0f2-99a4-47d4-b548-cd1c77e8468a
-- Email: pabloschonwiesner@gmail.com
-- Tenant: Sliema Local Council (a3c23290-62e5-4597-b6c5-1d10652ad77d)
-- Role: Executive_Secretary

-- Step 1: Create user in auth.users table
INSERT INTO auth.users (
  instance_id,
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  recovery_sent_at,
  last_sign_in_at,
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
  'pabloschonwiesner@gmail.com',
  crypt('TempPassword123!', gen_salt('bf')), -- Temporary password
  NOW(),
  NULL,
  NULL,
  '{"provider":"email","providers":["email"]}',
  '{"name":"Pablo Schonwiesner"}',
  NOW(),
  NOW(),
  '',
  '',
  '',
  ''
)
RETURNING id;

-- Note: Copy the returned user ID and use it in Step 2

-- Step 2: Create tenant_member record (replace USER_ID_FROM_STEP_1 with actual ID)
-- INSERT INTO tenant_members (
--   user_id,
--   tenant_id,
--   role,
--   active,
--   created_at,
--   updated_at
-- ) VALUES (
--   'USER_ID_FROM_STEP_1', -- Replace with ID from Step 1
--   'a3c23290-62e5-4597-b6c5-1d10652ad77d',
--   'Executive_Secretary',
--   true,
--   NOW(),
--   NOW()
-- );

-- Step 3: Mark invitation as accepted
-- UPDATE invites
-- SET 
--   email_status = 'accepted',
--   email_sent_at = NOW()
-- WHERE id = 'db1ed0f2-99a4-47d4-b548-cd1c77e8468a';

-- Step 4: Log activity
-- INSERT INTO activity_log (
--   action,
--   entity_type,
--   entity_id,
--   user_id,
--   changes,
--   tenant_id
-- ) VALUES (
--   'user_registered',
--   'user',
--   'USER_ID_FROM_STEP_1', -- Replace with ID from Step 1
--   'USER_ID_FROM_STEP_1', -- Replace with ID from Step 1
--   jsonb_build_object(
--     'email', 'pabloschonwiesner@gmail.com',
--     'role', 'Executive_Secretary',
--     'via_invite', 'db1ed0f2-99a4-47d4-b548-cd1c77e8468a'
--   ),
--   'a3c23290-62e5-4597-b6c5-1d10652ad77d'
-- );

-- Login credentials:
-- Email: pabloschonwiesner@gmail.com
-- Password: TempPassword123!
-- (User should change password after first login)
