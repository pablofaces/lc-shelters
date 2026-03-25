-- Manual script to send invitation email for pending invite
-- Run this in Supabase SQL Editor

-- Step 1: Check the pending invite
SELECT 
  id,
  email,
  role,
  token,
  email_status,
  created_at
FROM invites
WHERE email = 'pabloschonwiesner@gmail.com'
  AND email_status = 'pending';

-- Step 2: Get the formatted email data
SELECT get_invite_email_data('db1ed0f2-99a4-47d4-b548-cd1c77e8468a'::uuid);

-- Step 3: You need to manually call the Edge Function with this data:
-- Go to: https://dmejdxjbvzltxwrafdub.supabase.co/functions/v1/send-email
-- Method: POST
-- Headers:
--   Content-Type: application/json
--   Authorization: Bearer YOUR_SERVICE_ROLE_KEY
-- Body:
/*
{
  "to": "pabloschonwiesner@gmail.com",
  "template": "user-invitation",
  "data": {
    "title": "",
    "firstName": "Pablo",
    "lastName": "Schonwiesner",
    "councilName": "Sliema Local Council",
    "designation": "Executive Secretary",
    "email": "pabloschonwiesner@gmail.com",
    "invitationUrl": "http://localhost:5173/register?token=267f1572-d40b-43e7-8bf2-7105bd4fe038",
    "expiryDate": "01/04/2026",
    "supportUrl": "http://localhost:5173/support"
  }
}
*/

-- Step 4: After sending the email successfully, mark it as sent:
SELECT mark_invite_email_sent('db1ed0f2-99a4-47d4-b548-cd1c77e8468a'::uuid);

-- Step 5: Verify it was marked as sent
SELECT 
  id,
  email,
  email_status,
  email_sent_at
FROM invites
WHERE id = 'db1ed0f2-99a4-47d4-b548-cd1c77e8468a';
