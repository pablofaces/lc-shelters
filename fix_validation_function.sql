-- =====================================================
-- FIXED: validate_surveyor_invitation (without bus_stops_ref)
-- =====================================================

DROP FUNCTION IF EXISTS validate_surveyor_invitation(text);

CREATE OR REPLACE FUNCTION validate_surveyor_invitation(
  p_invitation_token TEXT
)
RETURNS JSON AS $$
DECLARE
  v_invitation surveyor_invitations;
  v_project RECORD;
  v_result JSON;
  v_valid BOOLEAN := false;
  v_error TEXT := NULL;
BEGIN
  -- Get invitation
  SELECT * INTO v_invitation
  FROM surveyor_invitations
  WHERE invitation_token = p_invitation_token;
  
  -- Check if invitation exists
  IF NOT FOUND THEN
    v_error := 'Invalid invitation token';
  -- Check if expired
  ELSIF v_invitation.expires_at < NOW() THEN
    v_error := 'Invitation has expired';
    UPDATE surveyor_invitations
    SET status = 'expired'
    WHERE id = v_invitation.id;
  -- Check if already completed
  ELSIF v_invitation.status = 'completed' THEN
    v_error := 'Survey already submitted';
  -- Check if cancelled
  ELSIF v_invitation.status = 'cancelled' THEN
    v_error := 'Invitation has been cancelled';
  ELSE
    v_valid := true;
  END IF;
  
  -- If valid, get project info
  IF v_valid THEN
    SELECT 
      p.id,
      p.bus_stop_id,
      p.tenant_id,
      p.created_at,
      t.name as tenant_name,
      t.id as tenant_id
    INTO v_project
    FROM projects p
    JOIN tenants t ON t.id = p.tenant_id
    WHERE p.id = v_invitation.project_id;
  END IF;
  
  -- Build result (without bus_stop data since table doesn't exist)
  SELECT json_build_object(
    'valid', v_valid,
    'error', v_error,
    'invitation', CASE WHEN v_valid THEN
      json_build_object(
        'id', v_invitation.id,
        'project_id', v_invitation.project_id,
        'tenant_id', v_project.tenant_id,
        'surveyor_email', v_invitation.surveyor_email,
        'additional_notes', v_invitation.additional_notes,
        'invited_at', v_invitation.invited_at,
        'expires_at', v_invitation.expires_at,
        'status', v_invitation.status
      )
    ELSE NULL END,
    'project', CASE WHEN v_valid THEN
      json_build_object(
        'bus_stop_id', v_project.bus_stop_id,
        'tenant_id', v_project.tenant_id,
        'tenant_name', v_project.tenant_name,
        'created_at', v_project.created_at
      )
    ELSE NULL END,
    'bus_stop', NULL
  ) INTO v_result;
  
  RETURN v_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Test it
SELECT validate_surveyor_invitation('WbI5fXdsAx3boaUe2qZQocPIcVxxPefn9ssEs99d6eg=') as result;
