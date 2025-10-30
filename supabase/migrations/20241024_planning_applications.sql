-- =====================================================
-- PLANNING APPLICATION SYSTEM - PHASE 3: PA TRACKING
-- Track PA Malta applications and decisions
-- =====================================================

-- Create planning_applications table
CREATE TABLE IF NOT EXISTS planning_applications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id UUID NOT NULL REFERENCES projects(id),
  architect_invitation_id UUID REFERENCES architect_invitations(id),
  
  -- PA Malta Reference
  pa_reference_number VARCHAR(50) UNIQUE,
  pa_submitted_date DATE,
  pa_submitted_by UUID REFERENCES auth.users(id),
  
  -- Current Status
  current_status VARCHAR(100) NOT NULL DEFAULT 'draft',
    CHECK (current_status IN (
      'draft',
      'ready_for_submission',
      'submitted',
      'under_review',
      'additional_info_requested',
      'amendments_requested',
      'pending_decision',
      'approved',
      'approved_with_conditions',
      'refused',
      'withdrawn'
    )),
  
  -- PA Malta Portal Link
  pa_portal_link TEXT,
  
  -- Consultation Tracking
  tm_consultation_requested BOOLEAN DEFAULT false,
  tm_consultation_response_date DATE,
  tm_consultation_status VARCHAR(50),
  
  im_consultation_requested BOOLEAN DEFAULT false,
  im_consultation_response_date DATE,
  im_consultation_status VARCHAR(50),
  
  -- Additional Information Requests
  additional_info_requested_date DATE,
  additional_info_due_date DATE,
  additional_info_submitted_date DATE,
  additional_info_notes TEXT,
  
  -- Decision
  pa_decision_date DATE,
  decision_type VARCHAR(50),
    CHECK (decision_type IN ('approved', 'approved_with_conditions', 'refused', NULL)),
  decision_notes TEXT,
  decision_notice_uploaded BOOLEAN DEFAULT false,
  decision_notice_url TEXT,
  
  -- Conditions (if approved with conditions)
  conditions TEXT[],
  
  -- Timeline tracking
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create pa_status_history table for audit trail
CREATE TABLE IF NOT EXISTS pa_status_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  planning_application_id UUID NOT NULL REFERENCES planning_applications(id),
  
  -- Status change
  from_status VARCHAR(100),
  to_status VARCHAR(100) NOT NULL,
  changed_by UUID NOT NULL REFERENCES auth.users(id),
  changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  
  -- Notes
  notes TEXT,
  
  -- Metadata
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_planning_applications_project ON planning_applications(project_id);
CREATE INDEX IF NOT EXISTS idx_planning_applications_pa_ref ON planning_applications(pa_reference_number);
CREATE INDEX IF NOT EXISTS idx_planning_applications_status ON planning_applications(current_status);
CREATE INDEX IF NOT EXISTS idx_pa_status_history_application ON pa_status_history(planning_application_id);

-- RLS Policies for planning_applications

-- Councils can manage applications for their projects
CREATE POLICY "councils_can_manage_planning_applications"
  ON planning_applications FOR ALL
  TO authenticated
  USING (
    project_id IN (
      SELECT id FROM projects
      WHERE tenant_id IN (
        SELECT tenant_id FROM tenant_members
        WHERE user_id = auth.uid() AND active = true
      )
    )
  );

-- Faces can view all planning applications
CREATE POLICY "faces_can_view_planning_applications"
  ON planning_applications FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM tenant_members tm
      JOIN tenants t ON t.id = tm.tenant_id
      WHERE tm.user_id = auth.uid()
        AND tm.active = true
        AND t.type = 'Faces'
    )
  );

-- RLS Policies for pa_status_history
CREATE POLICY "users_can_view_pa_status_history"
  ON pa_status_history FOR SELECT
  TO authenticated
  USING (
    planning_application_id IN (
      SELECT id FROM planning_applications
      WHERE project_id IN (
        SELECT id FROM projects
        WHERE tenant_id IN (
          SELECT tenant_id FROM tenant_members
          WHERE user_id = auth.uid() AND active = true
        )
      )
    )
    OR
    EXISTS (
      SELECT 1 FROM tenant_members tm
      JOIN tenants t ON t.id = tm.tenant_id
      WHERE tm.user_id = auth.uid()
        AND tm.active = true
        AND t.type = 'Faces'
    )
  );

-- RPC Function: Submit PA application
CREATE OR REPLACE FUNCTION submit_pa_application(
  p_project_id UUID,
  p_architect_invitation_id UUID,
  p_pa_reference_number VARCHAR,
  p_pa_portal_link TEXT,
  p_submitted_by UUID
) RETURNS UUID AS $$
DECLARE
  v_application_id UUID;
BEGIN
  -- Create planning application record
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
  
  -- Create status history entry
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
  
  -- Update project status
  UPDATE projects
  SET
    status = 'PA_SUBMITTED',
    planning_submitted_date = CURRENT_DATE,
    planning_reference = p_pa_reference_number,
    updated_at = NOW()
  WHERE id = p_project_id;
  
  RETURN v_application_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- RPC Function: Update PA status
CREATE OR REPLACE FUNCTION update_pa_status(
  p_application_id UUID,
  p_new_status VARCHAR,
  p_user_id UUID,
  p_notes TEXT DEFAULT NULL
) RETURNS BOOLEAN AS $$
DECLARE
  v_old_status VARCHAR;
  v_project_id UUID;
  v_project_status VARCHAR;
BEGIN
  -- Get current status and project
  SELECT current_status, project_id INTO v_old_status, v_project_id
  FROM planning_applications
  WHERE id = p_application_id;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Planning application not found';
  END IF;
  
  -- Update application status
  UPDATE planning_applications
  SET
    current_status = p_new_status,
    updated_at = NOW()
  WHERE id = p_application_id;
  
  -- Create status history entry
  INSERT INTO pa_status_history (
    planning_application_id,
    from_status,
    to_status,
    changed_by,
    notes
  ) VALUES (
    p_application_id,
    v_old_status,
    p_new_status,
    p_user_id,
    p_notes
  );
  
  -- Update project status based on PA status
  CASE p_new_status
    WHEN 'under_review' THEN
      v_project_status := 'PA_UNDER_REVIEW';
    WHEN 'additional_info_requested' THEN
      v_project_status := 'PA_ADDITIONAL_INFO_REQUESTED';
    WHEN 'amendments_requested' THEN
      v_project_status := 'PA_AMENDMENTS_REQUESTED';
    WHEN 'pending_decision' THEN
      v_project_status := 'PA_PENDING_DECISION';
    WHEN 'approved' THEN
      v_project_status := 'PA_APPROVED';
    WHEN 'approved_with_conditions' THEN
      v_project_status := 'PA_APPROVED_WITH_CONDITIONS';
    WHEN 'refused' THEN
      v_project_status := 'PA_REFUSED';
    ELSE
      v_project_status := NULL;
  END CASE;
  
  IF v_project_status IS NOT NULL THEN
    UPDATE projects
    SET status = v_project_status, updated_at = NOW()
    WHERE id = v_project_id;
  END IF;
  
  RETURN true;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- RPC Function: Upload decision notice
CREATE OR REPLACE FUNCTION upload_pa_decision_notice(
  p_application_id UUID,
  p_decision_type VARCHAR,
  p_decision_notice_url TEXT,
  p_decision_notes TEXT,
  p_conditions TEXT[],
  p_user_id UUID
) RETURNS BOOLEAN AS $$
DECLARE
  v_project_id UUID;
BEGIN
  -- Get project ID
  SELECT project_id INTO v_project_id
  FROM planning_applications
  WHERE id = p_application_id;
  
  -- Update planning application
  UPDATE planning_applications
  SET
    pa_decision_date = CURRENT_DATE,
    decision_type = p_decision_type,
    decision_notes = p_decision_notes,
    decision_notice_uploaded = true,
    decision_notice_url = p_decision_notice_url,
    conditions = p_conditions,
    current_status = p_decision_type,
    updated_at = NOW()
  WHERE id = p_application_id;
  
  -- Create status history
  INSERT INTO pa_status_history (
    planning_application_id,
    from_status,
    to_status,
    changed_by,
    notes
  ) VALUES (
    p_application_id,
    'pending_decision',
    p_decision_type,
    p_user_id,
    'PA decision notice uploaded'
  );
  
  -- Update project
  UPDATE projects
  SET
    planning_decision_date = CURRENT_DATE,
    status = CASE p_decision_type
      WHEN 'approved' THEN 'PA_APPROVED'
      WHEN 'approved_with_conditions' THEN 'PA_APPROVED_WITH_CONDITIONS'
      WHEN 'refused' THEN 'PA_REFUSED'
    END,
    updated_at = NOW()
  WHERE id = v_project_id;
  
  RETURN true;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant permissions
GRANT EXECUTE ON FUNCTION submit_pa_application(UUID, UUID, VARCHAR, TEXT, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION update_pa_status(UUID, VARCHAR, UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION upload_pa_decision_notice(UUID, VARCHAR, TEXT, TEXT, TEXT[], UUID) TO authenticated;

-- Add planning fields to projects table if not exists
ALTER TABLE projects ADD COLUMN IF NOT EXISTS planning_reference VARCHAR(50);
ALTER TABLE projects ADD COLUMN IF NOT EXISTS planning_submitted_date DATE;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS planning_decision_date DATE;
