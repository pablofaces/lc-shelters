-- Fix documents table category check constraint to include 'photos'
-- This migration handles the case where the constraint may already exist

DO $$
DECLARE
    constraint_name TEXT;
BEGIN
    -- Find the existing constraint name
    SELECT con.conname INTO constraint_name
    FROM pg_constraint con
    JOIN pg_class rel ON rel.oid = con.conrelid
    JOIN pg_attribute att ON att.attrelid = con.conrelid AND att.attnum = ANY(con.conkey)
    WHERE rel.relname = 'documents'
      AND att.attname = 'category'
      AND con.contype = 'c'; -- check constraint

    -- Drop the existing constraint if it exists
    IF constraint_name IS NOT NULL THEN
        EXECUTE 'ALTER TABLE documents DROP CONSTRAINT ' || constraint_name;
    END IF;
END $$;

-- Create the updated constraint with 'photos' included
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
