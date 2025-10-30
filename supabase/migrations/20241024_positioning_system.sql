-- =====================================================
-- PLANNING APPLICATION SYSTEM - PHASE 1: POSITIONING
-- Add positioning package support to projects
-- =====================================================

-- Add positioning fields to projects table
ALTER TABLE projects ADD COLUMN IF NOT EXISTS
  -- Positioning package
  positioning_package_generated_at TIMESTAMPTZ,
  positioning_package_url TEXT,
  positioning_package_sent_to_council_at TIMESTAMPTZ,
  positioning_package_sent_by UUID REFERENCES auth.users(id),

  -- Council evaluation
  council_positioning_review_started_at TIMESTAMPTZ,
  council_positioning_approved_at TIMESTAMPTZ,
  council_positioning_approved_by UUID REFERENCES auth.users(id),
  council_positioning_rejected_at TIMESTAMPTZ,
  council_positioning_rejected_by UUID REFERENCES auth.users(id),
  council_positioning_rejection_reason TEXT,

  -- Architect engagement
  architect_engaged_at TIMESTAMPTZ,
  architect_engaged_by UUID REFERENCES auth.users(id);

-- Create positioning_packages table for structured storage
CREATE TABLE IF NOT EXISTS positioning_packages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id UUID NOT NULL REFERENCES projects(id),
  created_by UUID NOT NULL REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- Package metadata
  package_version INTEGER NOT NULL DEFAULT 1,
  total_file_size_bytes BIGINT DEFAULT 0,

  -- Status tracking
  status VARCHAR(50) NOT NULL DEFAULT 'draft',
    CHECK (status IN ('draft', 'generating', 'ready', 'sent_to_council', 'approved', 'rejected')),

  -- Council feedback
  council_feedback TEXT,
  council_approved_at TIMESTAMPTZ,
  council_approved_by UUID REFERENCES auth.users(id),

  -- File references (stored as JSON for flexibility)
  files JSONB DEFAULT '[]', -- Array of file objects with metadata

  -- Timestamps
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_positioning_packages_project ON positioning_packages(project_id);
CREATE INDEX IF NOT EXISTS idx_positioning_packages_status ON positioning_packages(status);
CREATE INDEX IF NOT EXISTS idx_positioning_packages_created_by ON positioning_packages(created_by);

-- RLS Policies for positioning_packages
-- Only Faces can create and update positioning packages
CREATE POLICY "faces_can_manage_positioning_packages"
  ON positioning_packages FOR ALL
  TO authenticated
  USING (
    -- Check if user is Faces
    EXISTS (
      SELECT 1 FROM tenant_members tm
      JOIN tenants t ON t.id = tm.tenant_id
      WHERE tm.user_id = auth.uid()
        AND tm.active = true
        AND t.type = 'Faces'
    )
  );

-- Councils can view positioning packages for their projects
CREATE POLICY "councils_can_view_positioning_packages"
  ON positioning_packages FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM projects p
      WHERE p.id = positioning_packages.project_id
        AND p.tenant_id IN (
          SELECT tenant_id FROM tenant_members
          WHERE user_id = auth.uid() AND active = true
        )
    )
  );

-- RPC Function: Generate positioning package
CREATE OR REPLACE FUNCTION generate_positioning_package(
  p_project_id UUID,
  p_user_id UUID
) RETURNS UUID AS $$
DECLARE
  v_package_id UUID;
  v_project_status TEXT;
BEGIN
  -- Check project status (should be after survey completion)
  SELECT status INTO v_project_status
  FROM projects WHERE id = p_project_id;

  IF v_project_status NOT IN ('SURVEY_COMPLETED', 'POSITIONING_COMPLETED') THEN
    RAISE EXCEPTION 'Project must have completed survey before positioning package can be generated';
  END IF;

  -- Create positioning package record
  INSERT INTO positioning_packages (
    project_id,
    created_by,
    status
  ) VALUES (
    p_project_id,
    p_user_id,
    'generating'
  ) RETURNING id INTO v_package_id;

  -- Update project status
  UPDATE projects
  SET
    positioning_package_generated_at = NOW(),
    updated_at = NOW()
  WHERE id = p_project_id;

  RETURN v_package_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- RPC Function: Submit positioning package for council review
CREATE OR REPLACE FUNCTION submit_positioning_package(
  p_package_id UUID,
  p_user_id UUID
) RETURNS BOOLEAN AS $$
DECLARE
  v_project_id UUID;
BEGIN
  -- Get project ID and validate ownership
  SELECT project_id INTO v_project_id
  FROM positioning_packages
  WHERE id = p_package_id AND created_by = p_user_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Positioning package not found or access denied';
  END IF;

  -- Update package status
  UPDATE positioning_packages
  SET
    status = 'sent_to_council',
    updated_at = NOW()
  WHERE id = p_package_id;

  -- Update project
  UPDATE projects
  SET
    positioning_package_sent_to_council_at = NOW(),
    positioning_package_sent_by = p_user_id,
    status = 'COUNCIL_EVALUATING_POSITIONING',
    updated_at = NOW()
  WHERE id = v_project_id;

  -- Create task for council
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
    p_user_id,
    'Positioning package ready for evaluation. Please review the positioning drawings and approve or request amendments.',
    'ELIGIBILITY_CLARIFICATION',
    'external',
    true,
    'pending',
    'high',
    NOW() + INTERVAL '7 days',
    p.tenant_id
  FROM projects p
  WHERE p.id = v_project_id;

  RETURN true;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- RPC Function: Council approve positioning package
CREATE OR REPLACE FUNCTION approve_positioning_package(
  p_package_id UUID,
  p_user_id UUID,
  p_feedback TEXT DEFAULT NULL
) RETURNS BOOLEAN AS $$
DECLARE
  v_project_id UUID;
BEGIN
  -- Get project ID and validate council access
  SELECT project_id INTO v_project_id
  FROM positioning_packages pp
  JOIN projects p ON p.id = pp.project_id
  WHERE pp.id = p_package_id
    AND p.tenant_id IN (
      SELECT tenant_id FROM tenant_members
      WHERE user_id = p_user_id AND active = true
    );

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Positioning package not found or access denied';
  END IF;

  -- Update package
  UPDATE positioning_packages
  SET
    status = 'approved',
    council_feedback = p_feedback,
    council_approved_at = NOW(),
    council_approved_by = p_user_id,
    updated_at = NOW()
  WHERE id = p_package_id;

  -- Update project
  UPDATE projects
  SET
    council_positioning_approved_at = NOW(),
    council_positioning_approved_by = p_user_id,
    status = 'POSITIONING_APPROVED',
    updated_at = NOW()
  WHERE id = v_project_id;

  -- Close council task
  UPDATE project_comments
  SET
    task_status = 'completed',
    completed_at = NOW(),
    completed_by = p_user_id,
    resolved = true,
    resolved_at = NOW(),
    resolved_by = p_user_id
  WHERE project_id = v_project_id
    AND is_task = true
    AND task_status = 'pending'
    AND comment_text LIKE '%Positioning package ready%';

  RETURN true;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- RPC Function: Council reject positioning package
CREATE OR REPLACE FUNCTION reject_positioning_package(
  p_package_id UUID,
  p_user_id UUID,
  p_rejection_reason TEXT
) RETURNS BOOLEAN AS $$
DECLARE
  v_project_id UUID;
BEGIN
  -- Get project ID and validate council access
  SELECT project_id INTO v_project_id
  FROM positioning_packages pp
  JOIN projects p ON p.id = pp.project_id
  WHERE pp.id = p_package_id
    AND p.tenant_id IN (
      SELECT tenant_id FROM tenant_members
      WHERE user_id = p_user_id AND active = true
    );

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Positioning package not found or access denied';
  END IF;

  -- Update package
  UPDATE positioning_packages
  SET
    status = 'rejected',
    council_feedback = p_rejection_reason,
    updated_at = NOW()
  WHERE id = p_package_id;

  -- Update project
  UPDATE projects
  SET
    council_positioning_rejected_at = NOW(),
    council_positioning_rejected_by = p_user_id,
    council_positioning_rejection_reason = p_rejection_reason,
    status = 'POSITIONING_REJECTED',
    updated_at = NOW()
  WHERE id = v_project_id;

  -- Update task to indicate rejection
  UPDATE project_comments
  SET
    comment_text = comment_text || ' - REJECTED: ' || p_rejection_reason,
    task_status = 'completed',
    completed_at = NOW(),
    completed_by = p_user_id
  WHERE project_id = v_project_id
    AND is_task = true
    AND task_status = 'pending'
    AND comment_text LIKE '%Positioning package ready%';

  RETURN true;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant permissions
GRANT EXECUTE ON FUNCTION generate_positioning_package(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION submit_positioning_package(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION approve_positioning_package(UUID, UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION reject_positioning_package(UUID, UUID, TEXT) TO authenticated;

-- Update project status enum if needed
-- (This would be handled in the types file update)

-- Add activity logging for positioning actions
-- (Triggers will be added in the next migration)
