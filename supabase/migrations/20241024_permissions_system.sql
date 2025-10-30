-- =====================================================
-- PERMISSIONS SYSTEM MIGRATION
-- Database-driven role and permission management
-- =====================================================

-- =====================================================
-- 1. ROLES TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT UNIQUE NOT NULL,
  display_name TEXT NOT NULL,
  description TEXT,
  is_council_specific BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index for faster lookups
CREATE INDEX idx_roles_name ON roles(name);
CREATE INDEX idx_roles_active ON roles(is_active);

-- =====================================================
-- 2. PERMISSIONS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  permission_key TEXT UNIQUE NOT NULL,
  display_name TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index for faster lookups
CREATE INDEX idx_permissions_key ON permissions(permission_key);
CREATE INDEX idx_permissions_category ON permissions(category);

-- =====================================================
-- 3. ROLE-PERMISSION MAPPING
-- =====================================================
CREATE TABLE IF NOT EXISTS role_permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  permission_key TEXT NOT NULL REFERENCES permissions(permission_key) ON DELETE CASCADE,
  granted BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(role_id, permission_key)
);

-- Indexes
CREATE INDEX idx_role_permissions_role ON role_permissions(role_id);
CREATE INDEX idx_role_permissions_permission ON role_permissions(permission_key);

-- =====================================================
-- 4. USER PERMISSION OVERRIDES
-- =====================================================
CREATE TABLE IF NOT EXISTS user_permission_overrides (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_member_id UUID NOT NULL REFERENCES tenant_members(id) ON DELETE CASCADE,
  permission_key TEXT NOT NULL REFERENCES permissions(permission_key) ON DELETE CASCADE,
  granted BOOLEAN NOT NULL,
  granted_by UUID NOT NULL REFERENCES users(id),
  granted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reason TEXT,
  UNIQUE(tenant_member_id, permission_key)
);

-- Indexes
CREATE INDEX idx_user_overrides_member ON user_permission_overrides(tenant_member_id);
CREATE INDEX idx_user_overrides_permission ON user_permission_overrides(permission_key);

-- =====================================================
-- 5. SEED BASE ROLES
-- =====================================================
INSERT INTO roles (name, display_name, description, is_council_specific) VALUES
  ('Owner', 'Owner', 'Full platform access - Super Administrator', false),
  ('Admin', 'Administrator', 'Administrative access with most permissions', false),
  ('User', 'User', 'Regular user with standard permissions', false),
  ('Viewer', 'Viewer', 'Read-only access', false),
  ('Executive_Secretary', 'Executive Secretary', 'Council main administrator - can submit applications', true),
  ('Mayor', 'Mayor', 'Council authorizer - approves applications', true)
ON CONFLICT (name) DO NOTHING;

-- =====================================================
-- 6. SEED PERMISSIONS
-- =====================================================
INSERT INTO permissions (permission_key, display_name, category, description) VALUES
  -- Application Management
  ('can_create_application', 'Create Application', 'application', 'Create new applications'),
  ('can_submit_application', 'Submit Application', 'application', 'Submit applications for review'),
  ('can_authorize_application', 'Authorize Application', 'application', 'Authorize submitted applications'),
  ('can_edit_application', 'Edit Application', 'application', 'Edit existing applications'),
  ('can_delete_application', 'Delete Application', 'application', 'Delete applications'),
  
  -- User Management
  ('can_invite_users', 'Invite Users', 'user_management', 'Invite new users to the system'),
  ('can_manage_users', 'Manage Users', 'user_management', 'Manage existing users'),
  ('can_assign_roles', 'Assign Roles', 'user_management', 'Assign roles to users'),
  ('can_remove_users', 'Remove Users', 'user_management', 'Remove users from the system'),
  
  -- Document Management
  ('can_upload_documents', 'Upload Documents', 'documents', 'Upload documents to applications'),
  ('can_delete_documents', 'Delete Documents', 'documents', 'Delete uploaded documents'),
  ('can_view_all_documents', 'View All Documents', 'documents', 'View all documents in the system'),
  
  -- Financial
  ('can_view_financial_data', 'View Financial Data', 'financial', 'Access financial information'),
  ('can_approve_payments', 'Approve Payments', 'financial', 'Approve payment requests'),
  
  -- Settings & Admin
  ('can_manage_tenant_settings', 'Manage Tenant Settings', 'settings', 'Modify tenant configuration'),
  ('can_view_audit_logs', 'View Audit Logs', 'settings', 'Access system audit logs'),
  
  -- Comments & Tasks
  ('can_create_comments', 'Create Comments', 'collaboration', 'Create comments on projects'),
  ('can_create_tasks', 'Create Tasks', 'collaboration', 'Create tasks for team members'),
  ('can_assign_tasks', 'Assign Tasks', 'collaboration', 'Assign tasks to users')
ON CONFLICT (permission_key) DO NOTHING;

-- =====================================================
-- 7. SEED ROLE-PERMISSION MAPPINGS
-- =====================================================

-- Owner: All permissions
INSERT INTO role_permissions (role_id, permission_key, granted)
SELECT r.id, p.permission_key, true
FROM roles r
CROSS JOIN permissions p
WHERE r.name = 'Owner'
ON CONFLICT (role_id, permission_key) DO NOTHING;

-- Admin: Most permissions except user removal
INSERT INTO role_permissions (role_id, permission_key, granted)
SELECT r.id, p.permission_key, true
FROM roles r
CROSS JOIN permissions p
WHERE r.name = 'Admin'
  AND p.permission_key NOT IN ('can_remove_users')
ON CONFLICT (role_id, permission_key) DO NOTHING;

-- User: Standard user permissions
INSERT INTO role_permissions (role_id, permission_key, granted)
SELECT r.id, p.permission_key, true
FROM roles r
CROSS JOIN permissions p
WHERE r.name = 'User'
  AND p.permission_key IN (
    'can_create_application',
    'can_edit_application',
    'can_upload_documents',
    'can_view_all_documents',
    'can_create_comments',
    'can_create_tasks'
  )
ON CONFLICT (role_id, permission_key) DO NOTHING;

-- Viewer: Read-only permissions
INSERT INTO role_permissions (role_id, permission_key, granted)
SELECT r.id, p.permission_key, true
FROM roles r
CROSS JOIN permissions p
WHERE r.name = 'Viewer'
  AND p.permission_key IN (
    'can_view_all_documents',
    'can_create_comments'
  )
ON CONFLICT (role_id, permission_key) DO NOTHING;

-- Executive_Secretary: Council admin permissions
INSERT INTO role_permissions (role_id, permission_key, granted)
SELECT r.id, p.permission_key, true
FROM roles r
CROSS JOIN permissions p
WHERE r.name = 'Executive_Secretary'
  AND p.permission_key IN (
    'can_create_application',
    'can_submit_application',
    'can_edit_application',
    'can_delete_application',
    'can_invite_users',
    'can_manage_users',
    'can_assign_roles',
    'can_remove_users',
    'can_upload_documents',
    'can_delete_documents',
    'can_view_all_documents',
    'can_view_financial_data',
    'can_manage_tenant_settings',
    'can_view_audit_logs',
    'can_create_comments',
    'can_create_tasks',
    'can_assign_tasks'
  )
ON CONFLICT (role_id, permission_key) DO NOTHING;

-- Mayor: Authorization-focused permissions
INSERT INTO role_permissions (role_id, permission_key, granted)
SELECT r.id, p.permission_key, true
FROM roles r
CROSS JOIN permissions p
WHERE r.name = 'Mayor'
  AND p.permission_key IN (
    'can_authorize_application',
    'can_edit_application',
    'can_upload_documents',
    'can_view_all_documents',
    'can_view_financial_data',
    'can_approve_payments',
    'can_view_audit_logs',
    'can_create_comments',
    'can_create_tasks',
    'can_assign_tasks'
  )
ON CONFLICT (role_id, permission_key) DO NOTHING;

-- =====================================================
-- 8. RLS POLICIES
-- =====================================================

-- Enable RLS
ALTER TABLE roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_permission_overrides ENABLE ROW LEVEL SECURITY;

-- Roles: Everyone can read, only admins can modify
CREATE POLICY "Roles are viewable by authenticated users"
  ON roles FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Roles are modifiable by owners only"
  ON roles FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM tenant_members tm
      WHERE tm.user_id = auth.uid()
      AND tm.role IN ('Owner', 'Executive_Secretary')
    )
  );

-- Permissions: Everyone can read, only admins can modify
CREATE POLICY "Permissions are viewable by authenticated users"
  ON permissions FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Permissions are modifiable by owners only"
  ON permissions FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM tenant_members tm
      WHERE tm.user_id = auth.uid()
      AND tm.role = 'Owner'
    )
  );

-- Role Permissions: Everyone can read, only admins can modify
CREATE POLICY "Role permissions are viewable by authenticated users"
  ON role_permissions FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Role permissions are modifiable by owners only"
  ON role_permissions FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM tenant_members tm
      WHERE tm.user_id = auth.uid()
      AND tm.role = 'Owner'
    )
  );

-- User Overrides: Users can view their own, admins can view all
CREATE POLICY "User permission overrides are viewable by user or admin"
  ON user_permission_overrides FOR SELECT
  TO authenticated
  USING (
    tenant_member_id IN (
      SELECT id FROM tenant_members WHERE user_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM tenant_members tm
      WHERE tm.user_id = auth.uid()
      AND tm.role IN ('Owner', 'Executive_Secretary', 'Admin')
    )
  );

CREATE POLICY "User permission overrides are modifiable by admins only"
  ON user_permission_overrides FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM tenant_members tm
      WHERE tm.user_id = auth.uid()
      AND tm.role IN ('Owner', 'Executive_Secretary', 'Admin')
    )
  );

-- =====================================================
-- 9. HELPER FUNCTIONS
-- =====================================================

-- Function to get all permissions for a role
CREATE OR REPLACE FUNCTION get_role_permissions(role_name TEXT)
RETURNS TABLE (permission_key TEXT, granted BOOLEAN) AS $$
BEGIN
  RETURN QUERY
  SELECT rp.permission_key, rp.granted
  FROM role_permissions rp
  JOIN roles r ON r.id = rp.role_id
  WHERE r.name = role_name AND r.is_active = true;
END;
$$ LANGUAGE plpgsql STABLE;

-- Function to check if user has permission
CREATE OR REPLACE FUNCTION user_has_permission(
  p_tenant_member_id UUID,
  p_permission_key TEXT
)
RETURNS BOOLEAN AS $$
DECLARE
  v_has_permission BOOLEAN;
  v_role_name TEXT;
BEGIN
  -- Get user's role
  SELECT role INTO v_role_name
  FROM tenant_members
  WHERE id = p_tenant_member_id;
  
  -- Check for user-specific override first
  SELECT granted INTO v_has_permission
  FROM user_permission_overrides
  WHERE tenant_member_id = p_tenant_member_id
    AND permission_key = p_permission_key
  LIMIT 1;
  
  -- If override exists, return it
  IF v_has_permission IS NOT NULL THEN
    RETURN v_has_permission;
  END IF;
  
  -- Otherwise check role permission
  SELECT rp.granted INTO v_has_permission
  FROM role_permissions rp
  JOIN roles r ON r.id = rp.role_id
  WHERE r.name = v_role_name
    AND rp.permission_key = p_permission_key
    AND r.is_active = true;
  
  RETURN COALESCE(v_has_permission, false);
END;
$$ LANGUAGE plpgsql STABLE;

-- =====================================================
-- 10. MIGRATE EXISTING user_role DATA
-- =====================================================

-- Update tenant_members: if user_role exists, copy to role column
UPDATE tenant_members
SET role = user_role
WHERE user_role IN ('Executive_Secretary', 'Mayor')
  AND user_role IS NOT NULL;

-- Drop user_role column (after migration complete)
-- ALTER TABLE tenant_members DROP COLUMN IF EXISTS user_role;

COMMENT ON TABLE roles IS 'System roles with permissions';
COMMENT ON TABLE permissions IS 'Available system permissions';
COMMENT ON TABLE role_permissions IS 'Mapping of roles to permissions';
COMMENT ON TABLE user_permission_overrides IS 'User-specific permission overrides';
