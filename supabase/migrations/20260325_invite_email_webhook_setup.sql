-- Setup for automatic invitation email sending via Database Webhooks
-- This approach is more reliable than pg_net triggers

-- First, ensure the invites table has all necessary fields for email sending
ALTER TABLE invites 
ADD COLUMN IF NOT EXISTS email_sent_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS email_status TEXT DEFAULT 'pending',
ADD COLUMN IF NOT EXISTS email_error TEXT;

-- Add check constraint for email_status
ALTER TABLE invites DROP CONSTRAINT IF EXISTS invites_email_status_check;
ALTER TABLE invites ADD CONSTRAINT invites_email_status_check 
CHECK (email_status IN ('pending', 'sent', 'failed', 'delivered', 'bounced'));

-- Create index for email status tracking
CREATE INDEX IF NOT EXISTS idx_invites_email_status ON invites(email_status);

-- Function to prepare invitation data for email webhook
CREATE OR REPLACE FUNCTION get_invite_email_data(p_invite_id UUID)
RETURNS JSON AS $$
DECLARE
  v_invite RECORD;
  v_tenant_name TEXT;
  v_result JSON;
BEGIN
  -- Get invite details
  SELECT * INTO v_invite
  FROM invites
  WHERE id = p_invite_id;
  
  IF NOT FOUND THEN
    RETURN NULL;
  END IF;
  
  -- Get tenant name
  SELECT name INTO v_tenant_name
  FROM tenants
  WHERE id = v_invite.tenant_id;
  
  -- Build email data
  SELECT json_build_object(
    'to', v_invite.email,
    'template', 'user-invitation',
    'data', json_build_object(
      'title', '',
      'firstName', split_part(v_invite.email, '@', 1),
      'lastName', '',
      'councilName', v_tenant_name,
      'designation', v_invite.role,
      'email', v_invite.email,
      'invitationUrl', 'https://your-app-url.com/register?token=' || v_invite.token,
      'expiryDate', to_char(v_invite.expires_at, 'DD/MM/YYYY'),
      'supportUrl', 'https://your-app-url.com/support'
    )
  ) INTO v_result;
  
  RETURN v_result;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

-- Function to mark email as sent
CREATE OR REPLACE FUNCTION mark_invite_email_sent(
  p_invite_id UUID,
  p_email_id TEXT DEFAULT NULL
)
RETURNS VOID AS $$
BEGIN
  UPDATE invites
  SET 
    email_sent_at = NOW(),
    email_status = 'sent'
  WHERE id = p_invite_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to mark email as failed
CREATE OR REPLACE FUNCTION mark_invite_email_failed(
  p_invite_id UUID,
  p_error TEXT
)
RETURNS VOID AS $$
BEGIN
  UPDATE invites
  SET 
    email_status = 'failed',
    email_error = p_error
  WHERE id = p_invite_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION get_invite_email_data IS 'Prepares invitation data for email webhook';
COMMENT ON FUNCTION mark_invite_email_sent IS 'Marks invitation email as sent';
COMMENT ON FUNCTION mark_invite_email_failed IS 'Marks invitation email as failed with error message';

-- Instructions for setting up Database Webhook:
-- 1. Go to Supabase Dashboard → Database → Webhooks
-- 2. Create new webhook:
--    - Name: "Send Invitation Emails"
--    - Table: invites
--    - Events: INSERT
--    - Type: HTTP Request
--    - Method: POST
--    - URL: https://dmejdxjbvzltxwrafdub.supabase.co/functions/v1/send-email
--    - HTTP Headers:
--      * Content-Type: application/json
--      * Authorization: Bearer YOUR_SERVICE_ROLE_KEY
--    - Payload: Use get_invite_email_data(NEW.id)
