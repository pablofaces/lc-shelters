-- =====================================================
-- PLANNING APPLICATION SYSTEM - ACTIVITY LOGGING INTEGRATION
-- Add comprehensive activity logging to all workflow RPC functions
-- =====================================================

-- Helper function to log activity
CREATE OR REPLACE FUNCTION log_planning_activity(
  p_entity_type VARCHAR,
  p_entity_id UUID,
  p_action VARCHAR,
  p_user_id UUID,
  p_tenant_id UUID,
  p_changes JSONB DEFAULT NULL
) RETURNS VOID AS $$
BEGIN
  INSERT INTO activity_log (
    entity_type,
    entity_id,
    action,
    user_id,
    tenant_id,
    changes,
    created_at
  ) VALUES (
    p_entity_type,
    p_entity_id,
    p_action,
    p_user_id,
    p_tenant_id,
    p_changes,
    NOW()
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Update generate_positioning_package with logging
CREATE OR REPLACE FUNCTION generate_positioning_package(
  p_project_id UUID,
  p_user_id UUID
) RETURNS UUID AS $$
DECLARE
  v_package_id UUID;
  v_tenant_id UUID;
BEGIN
  -- Get tenant ID
  SELECT tenant_id INTO v_tenant_id
  FROM projects
  WHERE id = p_project_id;
  
  -- Create package
  INSERT INTO positioning_packages (
    project_id,
    package_version,
    created_by
  ) VALUES (
    p_project_id,
    1,
    p_user_id
  ) RETURNING id INTO v_package_id;
  
  -- Log activity
  PERFORM log_planning_activity(
    'positioning_package',
    v_package_id,
    'package_generated',
    p_user_id,
    v_tenant_id,
    jsonb_build_object('project_id', p_project_id, 'version', 1)
  );
  
  RETURN v_package_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Update submit_positioning_package with logging and task creation
CREATE OR REPLACE FUNCTION submit_positioning_package(
  p_package_id UUID,
  p_user_id UUID
) RETURNS BOOLEAN AS $$
DECLARE
  v_project_id UUID;
  v_tenant_id UUID;
  v_council_tenant_id UUID;
BEGIN
  -- Get project and tenant info
  SELECT pp.project_id, p.tenant_id INTO v_project_id, v_council_tenant_id
  FROM positioning_packages pp
  JOIN projects p ON p.id = pp.project_id
  WHERE pp.id = p_package_id;
  
  -- Get Faces tenant ID
  SELECT id INTO v_tenant_id
  FROM tenants
  WHERE type = 'Faces'
  LIMIT 1;
  
  -- Update package
  UPDATE positioning_packages
  SET
    submitted_at = NOW(),
    submitted_by = p_user_id,
    status = 'sent_to_council',
    updated_at = NOW()
  WHERE id = p_package_id;
  
  -- Update project status
  UPDATE projects
  SET status = 'COUNCIL_EVALUATING_POSITIONING', updated_at = NOW()
  WHERE id = v_project_id;
  
  -- Create task for Council review
  INSERT INTO project_comments (
    project_id,
    tenant_id,
    user_id,
    comment_text,
    comment_type,
    visibility,
    is_task,
    task_status,
    priority,
    due_date,
    assigned_to_tenant_id
  ) VALUES (
    v_project_id,
    v_tenant_id,
    p_user_id,
    'Positioning package submitted by Faces NGO. Please review the positioning drawings and approve or request changes.',
    'POSITIONING_REVISION',
    'external',
    true,
    'pending',
    'high',
    NOW() + INTERVAL '5 days',
    v_council_tenant_id
  );
  
  -- Log activity
  PERFORM log_planning_activity(
    'positioning_package',
    p_package_id,
    'package_submitted_to_council',
    p_user_id,
    v_tenant_id,
    jsonb_build_object('project_id', v_project_id, 'status', 'sent_to_council')
  );
  
  RETURN true;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Update approve_positioning_package with logging
CREATE OR REPLACE FUNCTION approve_positioning_package(
  p_package_id UUID,
  p_user_id UUID,
  p_feedback TEXT DEFAULT NULL
) RETURNS BOOLEAN AS $$
DECLARE
  v_project_id UUID;
  v_tenant_id UUID;
BEGIN
  -- Get project and tenant
  SELECT pp.project_id, p.tenant_id INTO v_project_id, v_tenant_id
  FROM positioning_packages pp
  JOIN projects p ON p.id = pp.project_id
  WHERE pp.id = p_package_id;
  
  -- Update package
  UPDATE positioning_packages
  SET
    council_approved_at = NOW(),
    council_approved_by = p_user_id,
    council_feedback = p_feedback,
    status = 'approved',
    updated_at = NOW()
  WHERE id = p_package_id;
  
  -- Update project
  UPDATE projects
  SET status = 'POSITIONING_APPROVED', updated_at = NOW()
  WHERE id = v_project_id;
  
  -- Complete review task
  UPDATE project_comments
  SET task_status = 'completed', updated_at = NOW()
  WHERE project_id = v_project_id
    AND comment_type = 'POSITIONING_REVISION'
    AND task_status = 'pending';
  
  -- Log activity
  PERFORM log_planning_activity(
    'positioning_package',
    p_package_id,
    'package_approved_by_council',
    p_user_id,
    v_tenant_id,
    jsonb_build_object('project_id', v_project_id, 'feedback', p_feedback)
  );
  
  RETURN true;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Update reject_positioning_package with logging
CREATE OR REPLACE FUNCTION reject_positioning_package(
  p_package_id UUID,
  p_user_id UUID,
  p_rejection_reason TEXT
) RETURNS BOOLEAN AS $$
DECLARE
  v_project_id UUID;
  v_tenant_id UUID;
BEGIN
  -- Get project and tenant
  SELECT pp.project_id, p.tenant_id INTO v_project_id, v_tenant_id
  FROM positioning_packages pp
  JOIN projects p ON p.id = pp.project_id
  WHERE pp.id = p_package_id;
  
  -- Update package
  UPDATE positioning_packages
  SET
    council_feedback = p_rejection_reason,
    status = 'rejected',
    updated_at = NOW()
  WHERE id = p_package_id;
  
  -- Update project
  UPDATE projects
  SET status = 'POSITIONING_REJECTED', updated_at = NOW()
  WHERE id = v_project_id;
  
  -- Complete review task
  UPDATE project_comments
  SET task_status = 'completed', updated_at = NOW()
  WHERE project_id = v_project_id
    AND comment_type = 'POSITIONING_REVISION'
    AND task_status = 'pending';
  
  -- Log activity
  PERFORM log_planning_activity(
    'positioning_package',
    p_package_id,
    'package_rejected_by_council',
    p_user_id,
    v_tenant_id,
    jsonb_build_object('project_id', v_project_id, 'reason', p_rejection_reason)
  );
  
  RETURN true;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Update create_architect_invitation with logging
CREATE OR REPLACE FUNCTION create_architect_invitation(
  p_project_id UUID,
  p_tenant_id UUID,
  p_architect_firm_name VARCHAR,
  p_architect_name VARCHAR,
  p_architect_email VARCHAR,
  p_architect_phone VARCHAR,
  p_architect_license_number VARCHAR,
  p_invited_by UUID
) RETURNS UUID AS $$
DECLARE
  v_invitation_id UUID;
  v_token VARCHAR;
  v_expires_at TIMESTAMPTZ;
BEGIN
  v_token := encode(gen_random_bytes(32), 'hex');
  v_expires_at := NOW() + INTERVAL '90 days';
  
  INSERT INTO architect_invitations (
    project_id,
    tenant_id,
    architect_firm_name,
    architect_name,
    architect_email,
    architect_phone,
    architect_license_number,
    invitation_token,
    invited_by,
    expires_at
  ) VALUES (
    p_project_id,
    p_tenant_id,
    p_architect_firm_name,
    p_architect_name,
    p_architect_email,
    p_architect_phone,
    p_architect_license_number,
    v_token,
    p_invited_by,
    v_expires_at
  ) RETURNING id INTO v_invitation_id;
  
  UPDATE projects
  SET
    architect_engaged_at = NOW(),
    architect_engaged_by = p_invited_by,
    status = 'ARCHITECT_INVITED',
    updated_at = NOW()
  WHERE id = p_project_id;
  
  -- Log activity
  PERFORM log_planning_activity(
    'architect_invitation',
    v_invitation_id,
    'architect_invited',
    p_invited_by,
    p_tenant_id,
    jsonb_build_object(
      'project_id', p_project_id,
      'architect_name', p_architect_name,
      'architect_email', p_architect_email,
      'expires_at', v_expires_at
    )
  );
  
  RETURN v_invitation_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Update submit_architect_draft with logging and task creation
CREATE OR REPLACE FUNCTION submit_architect_draft(
  p_invitation_id UUID,
  p_notes TEXT DEFAULT NULL
) RETURNS BOOLEAN AS $$
DECLARE
  v_project_id UUID;
  v_tenant_id UUID;
BEGIN
  SELECT project_id, tenant_id INTO v_project_id, v_tenant_id
  FROM architect_invitations
  WHERE id = p_invitation_id;
  
  UPDATE architect_invitations
  SET
    draft_submitted_at = NOW(),
    draft_review_status = 'submitted',
    status = 'draft_submitted',
    revision_notes = p_notes,
    updated_at = NOW()
  WHERE id = p_invitation_id;
  
  UPDATE projects
  SET status = 'ARCHITECT_DRAFT_SUBMITTED', updated_at = NOW()
  WHERE id = v_project_id;
  
  -- Create task for council review
  INSERT INTO project_comments (
    project_id,
    tenant_id,
    user_id,
    comment_text,
    comment_type,
    visibility,
    is_task,
    task_status,
    priority,
    due_date,
    assigned_to_tenant_id
  )
  SELECT
    p.id,
    p.tenant_id,
    ai.invited_by,
    'PA application draft submitted by architect. Please review and approve or request amendments.',
    'PA_RESPONSE_NEEDED',
    'external',
    true,
    'pending',
    'high',
    NOW() + INTERVAL '5 days',
    p.tenant_id
  FROM projects p
  JOIN architect_invitations ai ON ai.project_id = p.id
  WHERE p.id = v_project_id AND ai.id = p_invitation_id;
  
  -- Log activity
  PERFORM log_planning_activity(
    'architect_invitation',
    p_invitation_id,
    'draft_submitted',
    (SELECT invited_by FROM architect_invitations WHERE id = p_invitation_id),
    v_tenant_id,
    jsonb_build_object('project_id', v_project_id, 'notes', p_notes)
  );
  
  RETURN true;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Update submit_pa_application with logging
CREATE OR REPLACE FUNCTION submit_pa_application(
  p_project_id UUID,
  p_architect_invitation_id UUID,
  p_pa_reference_number VARCHAR,
  p_pa_portal_link TEXT,
  p_submitted_by UUID
) RETURNS UUID AS $$
DECLARE
  v_application_id UUID;
  v_tenant_id UUID;
BEGIN
  SELECT tenant_id INTO v_tenant_id
  FROM projects
  WHERE id = p_project_id;
  
  INSERT INTO planning_applications (
    project_id,
    architect_invitation_id,
    pa_reference_number,
    pa_submitted_date,
    pa_submitted_by,
    pa_portal_link,
    current_status
  ) VALUES (
    p_project_id,
    p_architect_invitation_id,
    p_pa_reference_number,
    CURRENT_DATE,
    p_submitted_by,
    p_pa_portal_link,
    'submitted'
  ) RETURNING id INTO v_application_id;
  
  INSERT INTO pa_status_history (
    planning_application_id,
    from_status,
    to_status,
    changed_by,
    notes
  ) VALUES (
    v_application_id,
    'draft',
    'submitted',
    p_submitted_by,
    'PA application submitted to PA Malta'
  );
  
  UPDATE projects
  SET
    status = 'PA_SUBMITTED',
    planning_submitted_date = CURRENT_DATE,
    planning_reference = p_pa_reference_number,
    updated_at = NOW()
  WHERE id = p_project_id;
  
  -- Log activity
  PERFORM log_planning_activity(
    'planning_application',
    v_application_id,
    'pa_submitted',
    p_submitted_by,
    v_tenant_id,
    jsonb_build_object(
      'project_id', p_project_id,
      'pa_reference', p_pa_reference_number,
      'pa_portal_link', p_pa_portal_link
    )
  );
  
  RETURN v_application_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION log_planning_activity(VARCHAR, UUID, VARCHAR, UUID, UUID, JSONB) TO authenticated;
