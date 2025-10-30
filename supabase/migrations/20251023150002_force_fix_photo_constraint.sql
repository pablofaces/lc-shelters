-- Force update of documents category constraint to include 'photos'
-- This approach will work even if previous migrations failed

-- Drop any existing category check constraint on documents table
DO $$
DECLARE
    constraint_rec RECORD;
BEGIN
    FOR constraint_rec IN
        SELECT conname
        FROM pg_constraint con
        JOIN pg_class rel ON rel.oid = con.conrelid
        WHERE rel.relname = 'documents'
          AND con.contype = 'c'
          AND pg_get_constraintdef(con.oid) LIKE '%category%'
    LOOP
        EXECUTE 'ALTER TABLE documents DROP CONSTRAINT ' || constraint_rec.conname;
        RAISE NOTICE 'Dropped constraint: %', constraint_rec.conname;
    END LOOP;
END $$;

-- Add the new constraint with 'photos' included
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
