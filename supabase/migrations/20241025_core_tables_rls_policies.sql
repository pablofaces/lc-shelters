-- =====================================================
-- CORE TABLES RLS POLICIES
-- Comprehensive Row Level Security for all core tables
-- Date: October 24, 2025
-- Priority: CRITICAL SECURITY FIX
-- =====================================================

-- =====================================================
-- 1. PROJECTS TABLE
-- =====================================================

-- Enable RLS
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;

-- Councils can view their own projects
CREATE POLICY "Councils can view their own projects"
  ON projects FOR SELECT
  TO authenticated
  USING (
    tenant_id IN (
      SELECT tenant_id FROM tenant_members
      WHERE user_id = auth.uid() AND active = true
    )
  );

-- Faces can view all projects
CREATE POLICY "Faces can view all projects"
  ON projects FOR SELECT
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

-- Councils can insert projects for their tenant
CREATE POLICY "Councils can create projects"
  ON projects FOR INSERT
  TO authenticated
  WITH CHECK (
    tenant_id IN (
      SELECT tenant_id FROM tenant_members
      WHERE user_id = auth.uid() 
        AND active = true
        AND role IN ('Owner', 'Admin', 'Executive_Secretary')
    )
  );

-- Councils can update their own projects
CREATE POLICY "Councils can update their projects"
  ON projects FOR UPDATE
  TO authenticated
  USING (
    tenant_id IN (
      SELECT tenant_id FROM tenant_members
      WHERE user_id = auth.uid() AND active = true
    )
  )
  WITH CHECK (
    tenant_id IN (
      SELECT tenant_id FROM tenant_members
      WHERE user_id = auth.uid() AND active = true
    )
  );

-- Only Owners can delete projects
CREATE POLICY "Owners can delete projects"
  ON projects FOR DELETE
  TO authenticated
  USING (
    tenant_id IN (
      SELECT tenant_id FROM tenant_members
      WHERE user_id = auth.uid() 
        AND active = true
        AND role = 'Owner'
    )
  );

-- =====================================================
-- 2. TENANT_MEMBERS TABLE
-- =====================================================

ALTER TABLE tenant_members ENABLE ROW LEVEL SECURITY;

-- Users can view members of their own tenant
CREATE POLICY "Users can view their tenant members"
  ON tenant_members FOR SELECT
  TO authenticated
  USING (
    tenant_id IN (
      SELECT tenant_id FROM tenant_members
      WHERE user_id = auth.uid() AND active = true
    )
  );

-- Admins can invite users to their tenant
CREATE POLICY "Admins can invite users"
  ON tenant_members FOR INSERT
  TO authenticated
  WITH CHECK (
    tenant_id IN (
      SELECT tenant_id FROM tenant_members
      WHERE user_id = auth.uid() 
        AND active = true
        AND role IN ('Owner', 'Admin')
    )
  );

-- Admins can update members in their tenant
CREATE POLICY "Admins can update members"
  ON tenant_members FOR UPDATE
  TO authenticated
  USING (
    tenant_id IN (
      SELECT tenant_id FROM tenant_members
      WHERE user_id = auth.uid() 
        AND active = true
        AND role IN ('Owner', 'Admin')
    )
  );

-- Owners can remove members
CREATE POLICY "Owners can remove members"
  ON tenant_members FOR DELETE
  TO authenticated
  USING (
    tenant_id IN (
      SELECT tenant_id FROM tenant_members
      WHERE user_id = auth.uid() 
        AND active = true
        AND role = 'Owner'
    )
  );

-- =====================================================
-- 3. APPLICATION_AUTHORIZATIONS TABLE
-- =====================================================

ALTER TABLE application_authorizations ENABLE ROW LEVEL SECURITY;

-- Users can view authorizations for their tenant's projects
CREATE POLICY "Users can view their project authorizations"
  ON application_authorizations FOR SELECT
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

-- Executive Secretary can create authorization requests
CREATE POLICY "ES can create authorization requests"
  ON application_authorizations FOR INSERT
  TO authenticated
  WITH CHECK (
    project_id IN (
      SELECT id FROM projects
      WHERE tenant_id IN (
        SELECT tenant_id FROM tenant_members
        WHERE user_id = auth.uid() 
          AND active = true
          AND role = 'Executive_Secretary'
      )
    )
  );

-- Mayor and ES can update authorizations
CREATE POLICY "Mayor and ES can update authorizations"
  ON application_authorizations FOR UPDATE
  TO authenticated
  USING (
    project_id IN (
      SELECT id FROM projects
      WHERE tenant_id IN (
        SELECT tenant_id FROM tenant_members
        WHERE user_id = auth.uid() 
          AND active = true
          AND role IN ('Mayor', 'Executive_Secretary')
      )
    )
  );

-- =====================================================
-- 4. DOCUMENTS TABLE
-- =====================================================

ALTER TABLE documents ENABLE ROW LEVEL SECURITY;

-- Users can view documents for projects they have access to
CREATE POLICY "Users can view project documents"
  ON documents FOR SELECT
  TO authenticated
  USING (
    project_id IN (
      SELECT id FROM projects
      WHERE tenant_id IN (
        SELECT tenant_id FROM tenant_members
        WHERE user_id = auth.uid() AND active = true
      )
    )
    OR
    -- Faces can view all documents
    EXISTS (
      SELECT 1 FROM tenant_members tm
      JOIN tenants t ON t.id = tm.tenant_id
      WHERE tm.user_id = auth.uid()
        AND tm.active = true
        AND t.type = 'Faces'
    )
  );

-- Users can upload documents to their projects
CREATE POLICY "Users can upload documents"
  ON documents FOR INSERT
  TO authenticated
  WITH CHECK (
    project_id IN (
      SELECT id FROM projects
      WHERE tenant_id IN (
        SELECT tenant_id FROM tenant_members
        WHERE user_id = auth.uid() AND active = true
      )
    )
  );

-- Users can update their own documents
CREATE POLICY "Users can update documents"
  ON documents FOR UPDATE
  TO authenticated
  USING (
    uploaded_by = auth.uid()
    OR
    project_id IN (
      SELECT id FROM projects
      WHERE tenant_id IN (
        SELECT tenant_id FROM tenant_members
        WHERE user_id = auth.uid() 
          AND active = true
          AND role IN ('Owner', 'Admin')
      )
    )
  );

-- Users can delete their own documents or admins can delete
CREATE POLICY "Users can delete documents"
  ON documents FOR DELETE
  TO authenticated
  USING (
    uploaded_by = auth.uid()
    OR
    project_id IN (
      SELECT id FROM projects
      WHERE tenant_id IN (
        SELECT tenant_id FROM tenant_members
        WHERE user_id = auth.uid() 
          AND active = true
          AND role IN ('Owner', 'Admin')
      )
    )
  );

-- =====================================================
-- 5. PROJECT_COMMENTS TABLE
-- =====================================================

ALTER TABLE project_comments ENABLE ROW LEVEL SECURITY;

-- Users can view comments based on visibility
CREATE POLICY "Users can view comments"
  ON project_comments FOR SELECT
  TO authenticated
  USING (
    -- Internal comments: only same tenant
    (visibility = 'internal' AND tenant_id IN (
      SELECT tenant_id FROM tenant_members
      WHERE user_id = auth.uid() AND active = true
    ))
    OR
    -- External comments: tenant or Faces
    (visibility = 'external' AND (
      tenant_id IN (
        SELECT tenant_id FROM tenant_members
        WHERE user_id = auth.uid() AND active = true
      )
      OR
      EXISTS (
        SELECT 1 FROM tenant_members tm
        JOIN tenants t ON t.id = tm.tenant_id
        WHERE tm.user_id = auth.uid()
          AND tm.active = true
          AND t.type = 'Faces'
      )
    ))
  );

-- Users can create comments on their projects
CREATE POLICY "Users can create comments"
  ON project_comments FOR INSERT
  TO authenticated
  WITH CHECK (
    project_id IN (
      SELECT id FROM projects
      WHERE tenant_id IN (
        SELECT tenant_id FROM tenant_members
        WHERE user_id = auth.uid() AND active = true
      )
    )
    OR
    -- Faces can comment on any project
    EXISTS (
      SELECT 1 FROM tenant_members tm
      JOIN tenants t ON t.id = tm.tenant_id
      WHERE tm.user_id = auth.uid()
        AND tm.active = true
        AND t.type = 'Faces'
    )
  );

-- Users can update their own comments
CREATE POLICY "Users can update their comments"
  ON project_comments FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid());

-- Users can delete their own comments or admins can delete
CREATE POLICY "Users can delete comments"
  ON project_comments FOR DELETE
  TO authenticated
  USING (
    user_id = auth.uid()
    OR
    tenant_id IN (
      SELECT tenant_id FROM tenant_members
      WHERE user_id = auth.uid() 
        AND active = true
        AND role IN ('Owner', 'Admin')
    )
  );

-- =====================================================
-- 6. TENANTS TABLE
-- =====================================================

ALTER TABLE tenants ENABLE ROW LEVEL SECURITY;

-- All authenticated users can view tenants
CREATE POLICY "Authenticated users can view tenants"
  ON tenants FOR SELECT
  TO authenticated
  USING (true);

-- Only system admins can create tenants (Faces type)
CREATE POLICY "System admins can create tenants"
  ON tenants FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM tenant_members tm
      JOIN tenants t ON t.id = tm.tenant_id
      WHERE tm.user_id = auth.uid()
        AND tm.active = true
        AND t.type = 'Faces'
        AND tm.role = 'Owner'
    )
  );

-- Tenant owners can update their own tenant
CREATE POLICY "Owners can update their tenant"
  ON tenants FOR UPDATE
  TO authenticated
  USING (
    id IN (
      SELECT tenant_id FROM tenant_members
      WHERE user_id = auth.uid() 
        AND active = true
        AND role = 'Owner'
    )
  );

-- =====================================================
-- 7. BUS_STOP_REFS TABLE
-- =====================================================

ALTER TABLE bus_stop_refs ENABLE ROW LEVEL SECURITY;

-- All authenticated users can view bus stops
CREATE POLICY "Authenticated users can view bus stops"
  ON bus_stop_refs FOR SELECT
  TO authenticated
  USING (true);

-- Only Faces can manage bus stops
CREATE POLICY "Faces can manage bus stops"
  ON bus_stop_refs FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM tenant_members tm
      JOIN tenants t ON t.id = tm.tenant_id
      WHERE tm.user_id = auth.uid()
        AND tm.active = true
        AND t.type = 'Faces'
        AND tm.role IN ('Owner', 'Admin')
    )
  );

-- =====================================================
-- 8. SHELTERS TABLE
-- =====================================================

ALTER TABLE shelters ENABLE ROW LEVEL SECURITY;

-- All authenticated users can view shelters
CREATE POLICY "Authenticated users can view shelters"
  ON shelters FOR SELECT
  TO authenticated
  USING (true);

-- Only Faces can manage shelters
CREATE POLICY "Faces can manage shelters"
  ON shelters FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM tenant_members tm
      JOIN tenants t ON t.id = tm.tenant_id
      WHERE tm.user_id = auth.uid()
        AND tm.active = true
        AND t.type = 'Faces'
        AND tm.role IN ('Owner', 'Admin')
    )
  );

-- =====================================================
-- VERIFICATION QUERIES
-- =====================================================

-- Run these to verify policies are created:
-- SELECT tablename, policyname FROM pg_policies WHERE schemaname = 'public' ORDER BY tablename;
-- SELECT tablename, rowsecurity FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename;
