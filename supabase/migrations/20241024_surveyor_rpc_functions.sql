-- =====================================================
-- SURVEYOR MODULE RPC FUNCTIONS
-- =====================================================

-- =====================================================
-- 1. CREATE SURVEYOR INVITATION
-- =====================================================
CREATE OR REPLACE FUNCTION create_surveyor_invitation(
  p_project_id UUID,
  p_surveyor_email TEXT,
  p_additional_notes TEXT DEFAULT NULL,
  p_invited_by UUID DEFAULT NULL
)
RETURNS JSON AS $$
DECLARE
  v_token TEXT;
  v_expires_at TIMESTAMPTZ;
  v_invitation_id UUID;
  v_result JSON;
BEGIN
  -- Generate secure token
  v_token := generate_invitation_token();
  
  -- Calculate expiry (30 days from now)
  v_expires_at := NOW() + INTERVAL '30 days';
  
  -- Insert invitation
  INSERT INTO surveyor_invitations (
    project_id,
    surveyor_email,
    invitation_token,
    additional_notes,
    invited_by,
    expires_at,
    delivery_deadline
  ) VALUES (
    p_project_id,
    p_surveyor_email,
    v_token,
    p_additional_notes,
    COALESCE(p_invited_by, auth.uid()),
    v_expires_at,
    v_expires_at
  )
  RETURNING id INTO v_invitation_id;
  
  -- Update project
  UPDATE projects
  SET 
    surveyor_email = p_surveyor_email,
    survey_requested_date = NOW(),
    survey_invitation_id = v_invitation_id
  WHERE id = p_project_id;
  
  -- Return result
  SELECT json_build_object(
    'invitation_id', v_invitation_id,
    'token', v_token,
    'expires_at', v_expires_at,
    'survey_link', '/survey/' || v_token
  ) INTO v_result;
  
  RETURN v_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- 2. VALIDATE SURVEYOR INVITATION
-- =====================================================
CREATE OR REPLACE FUNCTION validate_surveyor_invitation(
  p_invitation_token TEXT
)
RETURNS JSON AS $$
DECLARE
  v_invitation surveyor_invitations;
  v_project RECORD;
  v_bus_stop RECORD;
  v_result JSON;
  v_valid BOOLEAN;
  v_error TEXT;
BEGIN
  -- Get invitation
  SELECT * INTO v_invitation
  FROM surveyor_invitations
  WHERE invitation_token = p_invitation_token;
  
  -- Check if invitation exists
  IF NOT FOUND THEN
    v_valid := false;
    v_error := 'Invalid invitation token';
  -- Check if expired
  ELSIF v_invitation.expires_at < NOW() THEN
    v_valid := false;
    v_error := 'Invitation has expired';
    -- Update status
    UPDATE surveyor_invitations
    SET status = 'expired'
    WHERE id = v_invitation.id;
  -- Check if already completed
  ELSIF v_invitation.status = 'completed' THEN
    v_valid := false;
    v_error := 'Survey already submitted';
  -- Check if cancelled
  ELSIF v_invitation.status = 'cancelled' THEN
    v_valid := false;
    v_error := 'Invitation has been cancelled';
  ELSE
    v_valid := true;
    v_error := NULL;
  END IF;
  
  -- If valid, get project and bus stop info
  IF v_valid THEN
    SELECT p.*, t.name as tenant_name
    INTO v_project
    FROM projects p
    JOIN tenants t ON t.id = p.tenant_id
    WHERE p.id = v_invitation.project_id;
    
    SELECT *
    INTO v_bus_stop
    FROM bus_stops_ref
    WHERE tm_ref = v_project.bus_stop_id
    LIMIT 1;
  END IF;
  
  -- Build result
  SELECT json_build_object(
    'valid', v_valid,
    'error', v_error,
    'invitation', CASE WHEN v_valid THEN
      json_build_object(
        'id', v_invitation.id,
        'project_id', v_invitation.project_id,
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
        'tenant_name', v_project.tenant_name,
        'created_at', v_project.created_at
      )
    ELSE NULL END,
    'bus_stop', CASE WHEN v_valid AND v_bus_stop IS NOT NULL THEN
      json_build_object(
        'tm_ref', v_bus_stop.tm_ref,
        'street_name', v_bus_stop.street_name,
        'locality', v_bus_stop.locality,
        'lat', v_bus_stop.lat,
        'lng', v_bus_stop.lng
      )
    ELSE NULL END
  ) INTO v_result;
  
  RETURN v_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- 3. MARK INVITATION AS ACCESSED
-- =====================================================
CREATE OR REPLACE FUNCTION mark_surveyor_invitation_accessed(
  p_invitation_token TEXT
)
RETURNS BOOLEAN AS $$
BEGIN
  UPDATE surveyor_invitations
  SET 
    status = 'accessed',
    accessed_at = NOW()
  WHERE invitation_token = p_invitation_token
  AND status = 'pending';
  
  RETURN FOUND;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- 4. SUBMIT SURVEYOR SURVEY
-- =====================================================
CREATE OR REPLACE FUNCTION submit_surveyor_survey(
  p_invitation_token TEXT,
  p_survey_date DATE,
  p_survey_data JSON,
  p_cad_files JSON,
  p_pdf_report_path TEXT,
  p_data_file_path TEXT DEFAULT NULL,
  p_photos JSON DEFAULT NULL
)
RETURNS JSON AS $$
DECLARE
  v_invitation surveyor_invitations;
  v_survey_id UUID;
  v_result JSON;
BEGIN
  -- Get and validate invitation
  SELECT * INTO v_invitation
  FROM surveyor_invitations
  WHERE invitation_token = p_invitation_token
  AND status IN ('pending', 'accessed')
  AND expires_at > NOW();
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invalid or expired invitation';
  END IF;
  
  -- Insert survey data
  INSERT INTO survey_data (
    project_id,
    invitation_id,
    surveyor_email,
    survey_date,
    
    -- Extract measurements from JSON
    pavement_width_total,
    pavement_width_effective,
    pavement_width_minimum,
    carriageway_width,
    kerb_height,
    cross_fall_percentage,
    longitudinal_fall_percentage,
    
    distance_to_nearest_boundary,
    distance_to_nearest_tree,
    distance_to_nearest_furniture,
    distance_to_electrical_supply,
    
    trees_within_5m,
    trees_rpa_conflict,
    tree_survey_data,
    
    utilities_in_foundation_zone,
    nearest_manhole_distance,
    nearest_gully_distance,
    utility_notes,
    
    drainage_adequate,
    ponding_observed,
    drainage_notes,
    
    in_uca,
    in_aca,
    near_scheduled_property,
    heritage_notes,
    
    sightline_30m_clear,
    sightline_50m_clear,
    sightline_100m_clear,
    visibility_obstructions,
    
    dropped_kerb_present,
    tactile_paving_present,
    min_headroom_clearance,
    accessibility_notes,
    
    surface_material,
    surface_condition,
    surveyor_observations,
    survey_limitations,
    
    cad_files,
    pdf_report_path,
    data_file_path,
    photos
  ) VALUES (
    v_invitation.project_id,
    v_invitation.id,
    v_invitation.surveyor_email,
    p_survey_date,
    
    (p_survey_data->>'pavement_width_total')::DECIMAL,
    (p_survey_data->>'pavement_width_effective')::DECIMAL,
    (p_survey_data->>'pavement_width_minimum')::DECIMAL,
    (p_survey_data->>'carriageway_width')::DECIMAL,
    (p_survey_data->>'kerb_height')::INTEGER,
    (p_survey_data->>'cross_fall_percentage')::DECIMAL,
    (p_survey_data->>'longitudinal_fall_percentage')::DECIMAL,
    
    (p_survey_data->>'distance_to_nearest_boundary')::DECIMAL,
    (p_survey_data->>'distance_to_nearest_tree')::DECIMAL,
    (p_survey_data->>'distance_to_nearest_furniture')::DECIMAL,
    (p_survey_data->>'distance_to_electrical_supply')::DECIMAL,
    
    (p_survey_data->>'trees_within_5m')::INTEGER,
    (p_survey_data->>'trees_rpa_conflict')::BOOLEAN,
    p_survey_data->'tree_survey_data',
    
    (p_survey_data->>'utilities_in_foundation_zone')::BOOLEAN,
    (p_survey_data->>'nearest_manhole_distance')::DECIMAL,
    (p_survey_data->>'nearest_gully_distance')::DECIMAL,
    p_survey_data->>'utility_notes',
    
    (p_survey_data->>'drainage_adequate')::BOOLEAN,
    (p_survey_data->>'ponding_observed')::BOOLEAN,
    p_survey_data->>'drainage_notes',
    
    (p_survey_data->>'in_uca')::BOOLEAN,
    (p_survey_data->>'in_aca')::BOOLEAN,
    (p_survey_data->>'near_scheduled_property')::BOOLEAN,
    p_survey_data->>'heritage_notes',
    
    (p_survey_data->>'sightline_30m_clear')::BOOLEAN,
    (p_survey_data->>'sightline_50m_clear')::BOOLEAN,
    (p_survey_data->>'sightline_100m_clear')::BOOLEAN,
    p_survey_data->>'visibility_obstructions',
    
    (p_survey_data->>'dropped_kerb_present')::BOOLEAN,
    (p_survey_data->>'tactile_paving_present')::BOOLEAN,
    (p_survey_data->>'min_headroom_clearance')::DECIMAL,
    p_survey_data->>'accessibility_notes',
    
    p_survey_data->>'surface_material',
    p_survey_data->>'surface_condition',
    p_survey_data->>'surveyor_observations',
    p_survey_data->>'survey_limitations',
    
    p_cad_files,
    p_pdf_report_path,
    p_data_file_path,
    p_photos
  )
  RETURNING id INTO v_survey_id;
  
  -- Update invitation status
  UPDATE surveyor_invitations
  SET 
    status = 'completed',
    survey_submitted_at = NOW()
  WHERE id = v_invitation.id;
  
  -- Update project status
  UPDATE projects
  SET status = 'SURVEY_COMPLETED'
  WHERE id = v_invitation.project_id;
  
  -- Return result
  SELECT json_build_object(
    'success', true,
    'survey_id', v_survey_id,
    'message', 'Survey submitted successfully'
  ) INTO v_result;
  
  RETURN v_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- 5. REQUEST SURVEY EXTENSION
-- =====================================================
CREATE OR REPLACE FUNCTION request_survey_extension(
  p_invitation_token TEXT,
  p_surveyor_email TEXT,
  p_reason TEXT DEFAULT NULL
)
RETURNS JSON AS $$
DECLARE
  v_invitation surveyor_invitations;
  v_request_id UUID;
  v_result JSON;
BEGIN
  -- Get invitation
  SELECT * INTO v_invitation
  FROM surveyor_invitations
  WHERE invitation_token = p_invitation_token;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invalid invitation token';
  END IF;
  
  -- Create extension request
  INSERT INTO survey_extension_requests (
    invitation_id,
    surveyor_email,
    reason
  ) VALUES (
    v_invitation.id,
    p_surveyor_email,
    p_reason
  )
  RETURNING id INTO v_request_id;
  
  -- Return result
  SELECT json_build_object(
    'success', true,
    'request_id', v_request_id,
    'message', 'Extension request submitted. The council will review your request.'
  ) INTO v_result;
  
  RETURN v_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- 6. APPROVE SURVEY EXTENSION
-- =====================================================
CREATE OR REPLACE FUNCTION approve_survey_extension(
  p_request_id UUID,
  p_extension_days INTEGER,
  p_reviewed_by UUID DEFAULT NULL,
  p_review_notes TEXT DEFAULT NULL
)
RETURNS JSON AS $$
DECLARE
  v_request survey_extension_requests;
  v_old_invitation surveyor_invitations;
  v_new_token TEXT;
  v_new_expires_at TIMESTAMPTZ;
  v_new_invitation_id UUID;
  v_result JSON;
BEGIN
  -- Get extension request
  SELECT * INTO v_request
  FROM survey_extension_requests
  WHERE id = p_request_id;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Extension request not found';
  END IF;
  
  -- Get original invitation
  SELECT * INTO v_old_invitation
  FROM surveyor_invitations
  WHERE id = v_request.invitation_id;
  
  -- Generate new token and expiry
  v_new_token := generate_invitation_token();
  v_new_expires_at := NOW() + (p_extension_days || ' days')::INTERVAL;
  
  -- Create new invitation
  INSERT INTO surveyor_invitations (
    project_id,
    surveyor_email,
    invitation_token,
    additional_notes,
    invited_by,
    expires_at,
    delivery_deadline,
    original_invitation_id,
    extension_reason,
    extension_approved_by
  ) VALUES (
    v_old_invitation.project_id,
    v_old_invitation.surveyor_email,
    v_new_token,
    v_old_invitation.additional_notes,
    v_old_invitation.invited_by,
    v_new_expires_at,
    v_new_expires_at,
    v_old_invitation.id,
    v_request.reason,
    COALESCE(p_reviewed_by, auth.uid())
  )
  RETURNING id INTO v_new_invitation_id;
  
  -- Update extension request
  UPDATE survey_extension_requests
  SET 
    status = 'approved',
    reviewed_by = COALESCE(p_reviewed_by, auth.uid()),
    reviewed_at = NOW(),
    extension_days = p_extension_days,
    review_notes = p_review_notes,
    new_invitation_id = v_new_invitation_id
  WHERE id = p_request_id;
  
  -- Update project
  UPDATE projects
  SET survey_invitation_id = v_new_invitation_id
  WHERE id = v_old_invitation.project_id;
  
  -- Return result
  SELECT json_build_object(
    'success', true,
    'new_invitation_id', v_new_invitation_id,
    'new_token', v_new_token,
    'expires_at', v_new_expires_at,
    'survey_link', '/survey/' || v_new_token
  ) INTO v_result;
  
  RETURN v_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- 7. DENY SURVEY EXTENSION
-- =====================================================
CREATE OR REPLACE FUNCTION deny_survey_extension(
  p_request_id UUID,
  p_reviewed_by UUID DEFAULT NULL,
  p_review_notes TEXT DEFAULT NULL
)
RETURNS JSON AS $$
BEGIN
  UPDATE survey_extension_requests
  SET 
    status = 'denied',
    reviewed_by = COALESCE(p_reviewed_by, auth.uid()),
    reviewed_at = NOW(),
    review_notes = p_review_notes
  WHERE id = p_request_id;
  
  RETURN json_build_object(
    'success', true,
    'message', 'Extension request denied'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- RPC FUNCTIONS COMPLETE
-- =====================================================
