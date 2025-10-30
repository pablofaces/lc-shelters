-- =====================================================
-- SURVEYOR MODULE DATABASE SCHEMA
-- =====================================================
-- This migration creates all tables and functions needed
-- for the surveyor invitation and survey submission workflow
-- =====================================================

-- =====================================================
-- 1. SURVEYOR INVITATIONS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS surveyor_invitations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  surveyor_email TEXT NOT NULL,
  invitation_token TEXT UNIQUE NOT NULL,
  additional_notes TEXT,
  
  -- Timing
  invited_by UUID NOT NULL REFERENCES auth.users(id),
  invited_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL,
  delivery_deadline TIMESTAMPTZ NOT NULL,
  
  -- Status tracking
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accessed', 'completed', 'expired', 'cancelled')),
  accessed_at TIMESTAMPTZ,
  survey_submitted_at TIMESTAMPTZ,
  
  -- Extension tracking
  original_invitation_id UUID REFERENCES surveyor_invitations(id),
  extension_reason TEXT,
  extension_approved_by UUID REFERENCES auth.users(id),
  
  -- Metadata
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_surveyor_invitations_token ON surveyor_invitations(invitation_token);
CREATE INDEX idx_surveyor_invitations_project ON surveyor_invitations(project_id);
CREATE INDEX idx_surveyor_invitations_status ON surveyor_invitations(status);
CREATE INDEX idx_surveyor_invitations_expiry ON surveyor_invitations(expires_at);
CREATE INDEX idx_surveyor_invitations_email ON surveyor_invitations(surveyor_email);

-- =====================================================
-- 2. SURVEY DATA TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS survey_data (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  invitation_id UUID REFERENCES surveyor_invitations(id),
  surveyor_email TEXT NOT NULL,
  survey_date DATE NOT NULL,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  
  -- SITE MEASUREMENTS (in meters unless specified)
  pavement_width_total DECIMAL(5,2),
  pavement_width_effective DECIMAL(5,2),
  pavement_width_minimum DECIMAL(5,2),
  carriageway_width DECIMAL(5,2),
  kerb_height INTEGER, -- millimeters
  cross_fall_percentage DECIMAL(4,2),
  longitudinal_fall_percentage DECIMAL(4,2),
  
  -- CLEARANCES (in meters)
  distance_to_nearest_boundary DECIMAL(5,2),
  distance_to_nearest_tree DECIMAL(5,2),
  distance_to_nearest_furniture DECIMAL(5,2),
  distance_to_electrical_supply DECIMAL(6,2),
  
  -- TREES
  trees_within_5m INTEGER DEFAULT 0,
  trees_rpa_conflict BOOLEAN DEFAULT false,
  tree_survey_data JSONB, -- Full tree schedule array
  
  -- UTILITIES
  utilities_in_foundation_zone BOOLEAN DEFAULT false,
  nearest_manhole_distance DECIMAL(5,2),
  nearest_gully_distance DECIMAL(5,2),
  utility_notes TEXT,
  
  -- DRAINAGE
  drainage_adequate BOOLEAN,
  ponding_observed BOOLEAN DEFAULT false,
  drainage_notes TEXT,
  
  -- HERITAGE & PLANNING
  in_uca BOOLEAN DEFAULT false,
  in_aca BOOLEAN DEFAULT false,
  near_scheduled_property BOOLEAN DEFAULT false,
  heritage_notes TEXT,
  
  -- VISIBILITY (for advertising)
  sightline_30m_clear BOOLEAN,
  sightline_50m_clear BOOLEAN,
  sightline_100m_clear BOOLEAN,
  visibility_obstructions TEXT,
  
  -- ACCESSIBILITY
  dropped_kerb_present BOOLEAN,
  tactile_paving_present BOOLEAN,
  min_headroom_clearance DECIMAL(4,2),
  accessibility_notes TEXT,
  
  -- GENERAL OBSERVATIONS
  surface_material TEXT,
  surface_condition TEXT,
  surveyor_observations TEXT,
  survey_limitations TEXT,
  
  -- FILE REFERENCES
  cad_files JSONB, -- Array of file paths
  pdf_report_path TEXT,
  data_file_path TEXT,
  photos JSONB, -- Array of photo paths with metadata
  
  -- METADATA
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_survey_data_project ON survey_data(project_id);
CREATE INDEX idx_survey_data_invitation ON survey_data(invitation_id);
CREATE INDEX idx_survey_data_submitted ON survey_data(submitted_at);

-- =====================================================
-- 3. SURVEY EXTENSION REQUESTS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS survey_extension_requests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  invitation_id UUID NOT NULL REFERENCES surveyor_invitations(id) ON DELETE CASCADE,
  surveyor_email TEXT NOT NULL,
  reason TEXT,
  
  -- Request tracking
  requested_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'denied')),
  
  -- Approval tracking
  reviewed_by UUID REFERENCES auth.users(id),
  reviewed_at TIMESTAMPTZ,
  extension_days INTEGER, -- 14 or 30
  review_notes TEXT,
  
  -- New invitation if approved
  new_invitation_id UUID REFERENCES surveyor_invitations(id),
  
  -- Metadata
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_extension_requests_invitation ON survey_extension_requests(invitation_id);
CREATE INDEX idx_extension_requests_status ON survey_extension_requests(status);
CREATE INDEX idx_extension_requests_requested ON survey_extension_requests(requested_at);

-- =====================================================
-- 4. UPDATE PROJECTS TABLE
-- =====================================================
ALTER TABLE projects ADD COLUMN IF NOT EXISTS surveyor_email TEXT;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS survey_requested_date TIMESTAMPTZ;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS survey_invitation_id UUID REFERENCES surveyor_invitations(id);

-- =====================================================
-- 5. ROW LEVEL SECURITY (RLS) POLICIES
-- =====================================================

-- Enable RLS
ALTER TABLE surveyor_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE survey_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE survey_extension_requests ENABLE ROW LEVEL SECURITY;

-- Surveyor Invitations Policies
CREATE POLICY "Councils can create surveyor invitations"
  ON surveyor_invitations FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM projects p
      WHERE p.id = project_id
      AND p.tenant_id = (auth.jwt() ->> 'tenant_id')::uuid
    )
  );

CREATE POLICY "Councils can view their surveyor invitations"
  ON surveyor_invitations FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM projects p
      WHERE p.id = project_id
      AND p.tenant_id = (auth.jwt() ->> 'tenant_id')::uuid
    )
  );

CREATE POLICY "Public can view invitations by token"
  ON surveyor_invitations FOR SELECT
  USING (invitation_token IS NOT NULL);

CREATE POLICY "Councils can update their surveyor invitations"
  ON surveyor_invitations FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM projects p
      WHERE p.id = project_id
      AND p.tenant_id = (auth.jwt() ->> 'tenant_id')::uuid
    )
  );

-- Survey Data Policies
CREATE POLICY "Councils and Faces can view survey data"
  ON survey_data FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM projects p
      WHERE p.id = project_id
      AND (
        p.tenant_id = (auth.jwt() ->> 'tenant_id')::uuid
        OR (auth.jwt() ->> 'tenant_type') = 'Faces'
      )
    )
  );

CREATE POLICY "Public can insert survey data via invitation"
  ON survey_data FOR INSERT
  WITH CHECK (true); -- Validation done in RPC function

-- Extension Requests Policies
CREATE POLICY "Public can create extension requests"
  ON survey_extension_requests FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Councils can view extension requests"
  ON survey_extension_requests FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM surveyor_invitations si
      JOIN projects p ON p.id = si.project_id
      WHERE si.id = invitation_id
      AND p.tenant_id = (auth.jwt() ->> 'tenant_id')::uuid
    )
  );

CREATE POLICY "Councils can update extension requests"
  ON survey_extension_requests FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM surveyor_invitations si
      JOIN projects p ON p.id = si.project_id
      WHERE si.id = invitation_id
      AND p.tenant_id = (auth.jwt() ->> 'tenant_id')::uuid
    )
  );

-- =====================================================
-- 6. HELPER FUNCTIONS
-- =====================================================

-- Function to generate secure random token
CREATE OR REPLACE FUNCTION generate_invitation_token()
RETURNS TEXT AS $$
BEGIN
  RETURN encode(gen_random_bytes(32), 'base64');
END;
$$ LANGUAGE plpgsql;

-- Function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for updated_at
CREATE TRIGGER update_surveyor_invitations_updated_at
  BEFORE UPDATE ON surveyor_invitations
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_survey_data_updated_at
  BEFORE UPDATE ON survey_data
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_survey_extension_requests_updated_at
  BEFORE UPDATE ON survey_extension_requests
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- MIGRATION COMPLETE
-- =====================================================
