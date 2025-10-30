-- =====================================================
-- PLANNING APPLICATION SYSTEM - PHASE 2: ARCHITECT INVITATIONS
-- Architect invitation system with draft review workflow
-- =====================================================

-- Create architect_invitations table
CREATE TABLE IF NOT EXISTS architect_invitations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id UUID NOT NULL REFERENCES projects(id),
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  
  -- Architect details
  architect_firm_name VARCHAR(255) NOT NULL,
  architect_name VARCHAR(255) NOT NULL,
  architect_email VARCHAR(255) NOT NULL,
  architect_phone VARCHAR(50),
  architect_license_number VARCHAR(50),
  
  -- Invitation system (90-day expiry for PA process)
  invitation_token VARCHAR(255) UNIQUE NOT NULL,
  invited_by UUID NOT NULL REFERENCES auth.users(id),
  invited_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  accessed_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ NOT NULL,
  
  -- Info package
  info_package_url TEXT,
  info_package_generated_at TIMESTAMPTZ,
  
  -- Status
  status VARCHAR(50) NOT NULL DEFAULT 'pending',
    CHECK (status IN ('pending', 'accessed', 'in_progress', 'draft_submitted', 'expired', 'cancelled')),
  
  -- Draft submission tracking
  draft_submitted_at TIMESTAMPTZ,
  draft_review_status VARCHAR(50) DEFAULT 'pending',
    CHECK (draft_review_status IN ('pending', 'submitted', 'under_review', 'amendments_requested', 'approved', 'rejected')),
  
  -- Review workflow
  reviewed_by_council_user_id UUID REFERENCES auth.users(id),
  reviewed_by_faces_user_id UUID REFERENCES auth.users(id),
  council_review_date TIMESTAMPTZ,
  faces_review_date TIMESTAMPTZ,
  
  -- Revision tracking
  revision_number INTEGER DEFAULT 1,
  revision_notes TEXT,
  
  -- Approval
  approved_for_submission_at TIMESTAMPTZ,
  approved_for_submission_by UUID REFERENCES auth.users(id),
  
  -- Timestamps
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create architect_draft_reviews table
CREATE TABLE IF NOT EXISTS architect_draft_reviews (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  architect_invitation_id UUID NOT NULL REFERENCES architect_invitations(id),
  revision_number INTEGER NOT NULL,
  
  -- Reviewer
  reviewed_by UUID NOT NULL REFERENCES auth.users(id),
  reviewer_tenant_id UUID NOT NULL REFERENCES tenants(id),
  reviewer_role VARCHAR(50) NOT NULL, -- 'Council' or 'Faces'
  
  -- Review outcome
  review_status VARCHAR(50) NOT NULL,
    CHECK (review_status IN ('approved', 'amendments_requested', 'rejected')),
  review_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  
  -- Feedback
  review_notes TEXT,
  amendments_required TEXT[], -- Array of required changes
  
  -- Response
  architect_response TEXT,
  architect_response_date TIMESTAMPTZ,
  
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_architect_invitations_project ON architect_invitations(project_id);
CREATE INDEX IF NOT EXISTS idx_architect_invitations_token ON architect_invitations(invitation_token);
CREATE INDEX IF NOT EXISTS idx_architect_invitations_status ON architect_invitations(status);
CREATE INDEX IF NOT EXISTS idx_architect_invitations_email ON architect_invitations(architect_email);
CREATE INDEX IF NOT EXISTS idx_architect_draft_reviews_invitation ON architect_draft_reviews(architect_invitation_id);

-- RLS Policies for architect_invitations

-- Councils can manage invitations for their projects
CREATE POLICY "councils_can_manage_architect_invitations"
  ON architect_invitations FOR ALL
  TO authenticated
  USING (
    tenant_id IN (
      SELECT tenant_id FROM tenant_members
      WHERE user_id = auth.uid() AND active = true
    )
  );

-- Faces can view all architect invitations
CREATE POLICY "faces_can_view_architect_invitations"
  ON architect_invitations FOR SELECT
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

-- RLS Policies for architect_draft_reviews

-- Reviewers can create reviews
CREATE POLICY "reviewers_can_create_draft_reviews"
  ON architect_draft_reviews FOR INSERT
  TO authenticated
  WITH CHECK (
    reviewed_by = auth.uid()
    AND reviewer_tenant_id IN (
      SELECT tenant_id FROM tenant_members
      WHERE user_id = auth.uid() AND active = true
    )
  );

-- Users can view reviews for their tenant's invitations
CREATE POLICY "users_can_view_draft_reviews"
  ON architect_draft_reviews FOR SELECT
  TO authenticated
  USING (
    reviewer_tenant_id IN (
      SELECT tenant_id FROM tenant_members
      WHERE user_id = auth.uid() AND active = true
    )
    OR
    architect_invitation_id IN (
      SELECT id FROM architect_invitations
      WHERE tenant_id IN (
        SELECT tenant_id FROM tenant_members
        WHERE user_id = auth.uid() AND active = true
      )
    )
  );

-- RPC Function: Create architect invitation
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
  -- Generate unique token
  v_token := encode(gen_random_bytes(32), 'hex');
  
  -- Set expiry to 90 days (PA process timeline)
  v_expires_at := NOW() + INTERVAL '90 days';
  
  -- Create invitation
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
  
  -- Update project
  UPDATE projects
  SET
    architect_engaged_at = NOW(),
    architect_engaged_by = p_invited_by,
    status = 'ARCHITECT_INVITED',
    updated_at = NOW()
  WHERE id = p_project_id;
  
  RETURN v_invitation_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- RPC Function: Validate architect invitation
CREATE OR REPLACE FUNCTION validate_architect_invitation(
  p_token VARCHAR
) RETURNS TABLE (
  invitation_id UUID,
  project_id UUID,
  architect_name VARCHAR,
  architect_email VARCHAR,
  expires_at TIMESTAMPTZ,
  is_expired BOOLEAN,
  status VARCHAR,
  project_details JSONB
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    ai.id,
    ai.project_id,
    ai.architect_name,
    ai.architect_email,
    ai.expires_at,
    (ai.expires_at < NOW()) as is_expired,
    ai.status,
    jsonb_build_object(
      'bus_stop_id', p.bus_stop_id,
      'status', p.status,
      'tenant_name', t.name
    ) as project_details
  FROM architect_invitations ai
  JOIN projects p ON p.id = ai.project_id
  JOIN tenants t ON t.id = ai.tenant_id
  WHERE ai.invitation_token = p_token;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- RPC Function: Mark invitation accessed
CREATE OR REPLACE FUNCTION mark_architect_invitation_accessed(
  p_token VARCHAR
) RETURNS BOOLEAN AS $$
BEGIN
  UPDATE architect_invitations
  SET
    accessed_at = NOW(),
    status = 'accessed',
    updated_at = NOW()
  WHERE invitation_token = p_token
    AND accessed_at IS NULL;
  
  RETURN FOUND;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- RPC Function: Submit draft for review
CREATE OR REPLACE FUNCTION submit_architect_draft(
  p_invitation_id UUID,
  p_notes TEXT DEFAULT NULL
) RETURNS BOOLEAN AS $$
DECLARE
  v_project_id UUID;
BEGIN
  -- Get project ID
  SELECT project_id INTO v_project_id
  FROM architect_invitations
  WHERE id = p_invitation_id;
  
  -- Update invitation
  UPDATE architect_invitations
  SET
    draft_submitted_at = NOW(),
    draft_review_status = 'submitted',
    status = 'draft_submitted',
    revision_notes = p_notes,
    updated_at = NOW()
  WHERE id = p_invitation_id;
  
  -- Update project status
  UPDATE projects
  SET
    status = 'ARCHITECT_DRAFT_SUBMITTED',
    updated_at = NOW()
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
  
  RETURN true;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- RPC Function: Review architect draft
CREATE OR REPLACE FUNCTION review_architect_draft(
  p_invitation_id UUID,
  p_reviewer_id UUID,
  p_reviewer_tenant_id UUID,
  p_reviewer_role VARCHAR,
  p_review_status VARCHAR,
  p_review_notes TEXT,
  p_amendments_required TEXT[] DEFAULT NULL
) RETURNS UUID AS $$
DECLARE
  v_review_id UUID;
  v_revision_number INTEGER;
  v_project_id UUID;
BEGIN
  -- Get current revision number and project
  SELECT revision_number, project_id INTO v_revision_number, v_project_id
  FROM architect_invitations
  WHERE id = p_invitation_id;
  
  -- Create review record
  INSERT INTO architect_draft_reviews (
    architect_invitation_id,
    revision_number,
    reviewed_by,
    reviewer_tenant_id,
    reviewer_role,
    review_status,
    review_notes,
    amendments_required
  ) VALUES (
    p_invitation_id,
    v_revision_number,
    p_reviewer_id,
    p_reviewer_tenant_id,
    p_reviewer_role,
    p_review_status,
    p_review_notes,
    p_amendments_required
  ) RETURNING id INTO v_review_id;
  
  -- Update invitation based on review
  IF p_review_status = 'approved' THEN
    -- Check if both Council and Faces approved
    IF p_reviewer_role = 'Council' THEN
      UPDATE architect_invitations
      SET
        reviewed_by_council_user_id = p_reviewer_id,
        council_review_date = NOW(),
        updated_at = NOW()
      WHERE id = p_invitation_id;
    ELSE
      UPDATE architect_invitations
      SET
        reviewed_by_faces_user_id = p_reviewer_id,
        faces_review_date = NOW(),
        updated_at = NOW()
      WHERE id = p_invitation_id;
    END IF;
    
    -- If both approved, mark as approved for submission
    IF EXISTS (
      SELECT 1 FROM architect_invitations
      WHERE id = p_invitation_id
        AND reviewed_by_council_user_id IS NOT NULL
        AND reviewed_by_faces_user_id IS NOT NULL
    ) THEN
      UPDATE architect_invitations
      SET
        draft_review_status = 'approved',
        approved_for_submission_at = NOW(),
        approved_for_submission_by = p_reviewer_id,
        updated_at = NOW()
      WHERE id = p_invitation_id;
      
      UPDATE projects
      SET status = 'PA_DRAFT_APPROVED', updated_at = NOW()
      WHERE id = v_project_id;
    END IF;
    
  ELSIF p_review_status = 'amendments_requested' THEN
    UPDATE architect_invitations
    SET
      draft_review_status = 'amendments_requested',
      updated_at = NOW()
    WHERE id = p_invitation_id;
    
    UPDATE projects
    SET status = 'PA_DRAFT_AMENDMENTS_REQUESTED', updated_at = NOW()
    WHERE id = v_project_id;
  END IF;
  
  RETURN v_review_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant permissions
GRANT EXECUTE ON FUNCTION create_architect_invitation(UUID, UUID, VARCHAR, VARCHAR, VARCHAR, VARCHAR, VARCHAR, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION validate_architect_invitation(VARCHAR) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION mark_architect_invitation_accessed(VARCHAR) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION submit_architect_draft(UUID, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION review_architect_draft(UUID, UUID, UUID, VARCHAR, VARCHAR, TEXT, TEXT[]) TO authenticated;
