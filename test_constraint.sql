-- Test if 'photos' category is allowed
SELECT 'photos' IN (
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
) as photos_allowed;
