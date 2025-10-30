-- Emergency fix for documents category constraint
-- This will work regardless of current constraint state

-- First, try to drop the constraint by name (if it exists)
ALTER TABLE documents DROP CONSTRAINT IF EXISTS documents_category_check;

-- Then add the correct constraint
ALTER TABLE documents ADD CONSTRAINT documents_category_check
CHECK (category IN (
  'survey',
  'photos',
  'tm_precheck',
  'im_precheck',
  'enemalta_precheck',
  'technical_pack',
  'dno_application',
  'dno_approval',
  'certification',
  'survey_cad',
  'survey_pdf',
  'positioning_drawings_cad',
  'positioning_drawings_pdf',
  'positioning_documentation',
  'planning_application',
  'planning_decision_notice',
  'planning_pa_reference',
  'other'
));
