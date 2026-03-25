-- Add automatic email sending when invites are created
-- This updates the create_invite function to send emails via the send-email Edge Function

-- Update create_invite function to send invitation email
CREATE OR REPLACE FUNCTION create_invite(
  p_email TEXT,
  p_tenant_id UUID,
  p_role TEXT
)
RETURNS UUID AS $$
DECLARE
  v_token TEXT;
  v_invite_id UUID;
  v_tenant_name TEXT;
  v_invitation_url TEXT;
  v_expiry_date TEXT;
BEGIN
  -- Check authorization
  IF NOT EXISTS (
    SELECT 1 FROM tenant_members tm
    WHERE tm.user_id = auth.uid()
      AND tm.active = true
      AND (
        tm.role IN ('Owner', 'Admin', 'Executive_Secretary')
        OR EXISTS (
          SELECT 1 FROM tenants t
          WHERE t.id = tm.tenant_id
            AND t.type = 'Faces'
            AND tm.role = 'Admin'
        )
      )
  ) THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  -- Generate secure token
  v_token := encode(gen_random_bytes(32), 'base64');
  
  -- Get tenant name
  SELECT name INTO v_tenant_name
  FROM tenants
  WHERE id = p_tenant_id;
  
  -- Calculate expiry date (7 days from now)
  v_expiry_date := to_char(now() + interval '7 days', 'DD/MM/YYYY');
  
  -- Build invitation URL
  v_invitation_url := current_setting('app.settings.base_url', true) || '/register?token=' || v_token;
  
  -- Insert invite record
  INSERT INTO invites (
    email,
    tenant_id,
    role,
    token,
    expires_at,
    created_by
  )
  VALUES (
    p_email,
    p_tenant_id,
    p_role,
    v_token,
    now() + interval '7 days',
    auth.uid()
  )
  RETURNING id INTO v_invite_id;

  -- Log activity
  INSERT INTO activity_log (
    action,
    entity_type,
    entity_id,
    user_id,
    changes,
    tenant_id
  )
  VALUES (
    'invited',
    'user',
    v_invite_id,
    auth.uid(),
    jsonb_build_object(
      'email', p_email,
      'tenant_id', p_tenant_id,
      'role', p_role
    ),
    p_tenant_id
  );

  -- Send invitation email via Edge Function
  PERFORM net.http_post(
    url := current_setting('app.settings.supabase_url', true) || '/functions/v1/send-email',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || current_setting('app.settings.service_role_key', true)
    ),
    body := jsonb_build_object(
      'to', p_email,
      'template', 'user-invitation',
      'data', jsonb_build_object(
        'title', '',
        'firstName', split_part(p_email, '@', 1),
        'lastName', '',
        'councilName', v_tenant_name,
        'designation', p_role,
        'email', p_email,
        'invitationUrl', v_invitation_url,
        'expiryDate', v_expiry_date,
        'supportUrl', current_setting('app.settings.base_url', true) || '/support'
      )
    )
  );

  RETURN v_invite_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Add app settings if they don't exist
-- Note: These should be set via Supabase Dashboard -> Project Settings -> API
-- ALTER DATABASE postgres SET app.settings.base_url = 'https://your-app-url.com';
-- ALTER DATABASE postgres SET app.settings.supabase_url = 'https://dmejdxjbvzltxwrafdub.supabase.co';
-- ALTER DATABASE postgres SET app.settings.service_role_key = 'your-service-role-key';

COMMENT ON FUNCTION create_invite IS 'Creates user invitation and automatically sends invitation email via Edge Function';
