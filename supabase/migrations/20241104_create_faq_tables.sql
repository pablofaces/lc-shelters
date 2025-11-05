-- =====================================================
-- FAQ SYSTEM TABLES
-- =====================================================
-- Creates tables for managing FAQ items and categories
-- for the help center system
-- =====================================================

-- FAQ Categories Table
CREATE TABLE IF NOT EXISTS faq_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  icon TEXT NOT NULL,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- FAQ Items Table
CREATE TABLE IF NOT EXISTS faq_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  category TEXT NOT NULL,
  tags TEXT[] NOT NULL DEFAULT '{}',
  action_link_label TEXT,
  action_link_href TEXT,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  FOREIGN KEY (category) REFERENCES faq_categories(name) ON UPDATE CASCADE
);

-- Indexes
CREATE INDEX idx_faq_items_category ON faq_items(category);
CREATE INDEX idx_faq_items_is_active ON faq_items(is_active);
CREATE INDEX idx_faq_items_display_order ON faq_items(display_order);
CREATE INDEX idx_faq_categories_display_order ON faq_categories(display_order);
CREATE INDEX idx_faq_categories_is_active ON faq_categories(is_active);

-- Updated at triggers
CREATE TRIGGER update_faq_categories_updated_at
  BEFORE UPDATE ON faq_categories
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_faq_items_updated_at
  BEFORE UPDATE ON faq_items
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- RLS Policies
ALTER TABLE faq_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE faq_items ENABLE ROW LEVEL SECURITY;

-- Public read access for active FAQs
CREATE POLICY faq_categories_public_read ON faq_categories
  FOR SELECT
  TO authenticated, anon
  USING (is_active = true);

CREATE POLICY faq_items_public_read ON faq_items
  FOR SELECT
  TO authenticated, anon
  USING (is_active = true);

-- Admin full access (Faces tenant only)
CREATE POLICY faq_categories_admin_all ON faq_categories
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM tenant_members tm
      JOIN tenants t ON t.id = tm.tenant_id
      WHERE tm.user_id = auth.uid()
        AND tm.active = true
        AND t.type = 'Faces'
        AND tm.role IN ('Admin', 'Owner')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM tenant_members tm
      JOIN tenants t ON t.id = tm.tenant_id
      WHERE tm.user_id = auth.uid()
        AND tm.active = true
        AND t.type = 'Faces'
        AND tm.role IN ('Admin', 'Owner')
    )
  );

CREATE POLICY faq_items_admin_all ON faq_items
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM tenant_members tm
      JOIN tenants t ON t.id = tm.tenant_id
      WHERE tm.user_id = auth.uid()
        AND tm.active = true
        AND t.type = 'Faces'
        AND tm.role IN ('Admin', 'Owner')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM tenant_members tm
      JOIN tenants t ON t.id = tm.tenant_id
      WHERE tm.user_id = auth.uid()
        AND tm.active = true
        AND t.type = 'Faces'
        AND tm.role IN ('Admin', 'Owner')
    )
  );

-- =====================================================
-- SEED DATA: Default Categories
-- =====================================================

INSERT INTO faq_categories (name, icon, display_order) VALUES
  ('Getting Started', 'Rocket', 0),
  ('Projects', 'FolderKanban', 1),
  ('Surveys', 'MapPin', 2),
  ('Documents', 'FileText', 3),
  ('Users & Permissions', 'Users', 4),
  ('Technical', 'Settings', 5)
ON CONFLICT (name) DO NOTHING;

-- =====================================================
-- SEED DATA: Sample FAQs
-- =====================================================

INSERT INTO faq_items (question, answer, category, tags, display_order, is_active) VALUES
  (
    'How do I create a new project?',
    'To create a new project, navigate to the Projects page and click the "New Application" button. Fill in the required information including the bus stop location and preliminary photo, then submit for review.',
    'Getting Started',
    ARRAY['project', 'create', 'new'],
    0,
    true
  ),
  (
    'What documents are required for a survey?',
    'A complete survey requires CAD drawings (.dwg or .dxf format) including site location plan, block plan, and topographic survey. You also need a PDF report with measurements, tree survey data, and minimum 3 site photos.',
    'Surveys',
    ARRAY['survey', 'documents', 'requirements'],
    0,
    true
  ),
  (
    'How do I invite a surveyor?',
    'From the project detail page, click "Invite Surveyor" when the project status is SURVEY_REQUESTED. Enter the surveyor''s email and any additional notes. They will receive a secure link valid for 30 days.',
    'Surveys',
    ARRAY['surveyor', 'invite', 'email'],
    1,
    true
  ),
  (
    'What file formats are supported for uploads?',
    'We support: CAD files (.dwg, .dxf), GIS files (.geojson, .shp), Documents (.pdf, .doc, .docx, .xls, .xlsx), Images (.jpg, .jpeg, .png), and Archives (.zip).',
    'Documents',
    ARRAY['upload', 'files', 'formats'],
    0,
    true
  ),
  (
    'How do I add users to my organization?',
    'Faces admins can add users through the User Management page. Click "Invite User", enter their details, and they will receive an invitation email to set up their account.',
    'Users & Permissions',
    ARRAY['users', 'invite', 'permissions'],
    0,
    true
  )
ON CONFLICT DO NOTHING;

-- =====================================================
-- COMMENTS
-- =====================================================

COMMENT ON TABLE faq_categories IS 'FAQ categories for organizing help center content';
COMMENT ON TABLE faq_items IS 'FAQ items with questions, answers, and metadata';
COMMENT ON COLUMN faq_items.tags IS 'Array of searchable tags for the FAQ';
COMMENT ON COLUMN faq_items.action_link_label IS 'Optional label for action button (e.g., "Go to Projects")';
COMMENT ON COLUMN faq_items.action_link_href IS 'Optional URL for action button';
