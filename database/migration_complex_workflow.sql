-- Migration: Add complex workflow fields and statuses
-- Description: Adds new fields and statuses for the complex workflow implementation

-- Add new columns to projects table
ALTER TABLE projects
ADD COLUMN IF NOT EXISTS planning_reference TEXT,
ADD COLUMN IF NOT EXISTS survey_requested_date TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS positioning_completed_date TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS planning_submitted_date TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS planning_decision_date TIMESTAMPTZ;

-- Update the projects status enum to include new workflow statuses
-- Note: This requires careful handling of existing data
-- The new statuses will be added to the enum type

-- For PostgreSQL, we need to add new enum values to the existing type
-- This assumes the status column uses an enum type

DO $$
BEGIN
    -- Add new enum values if they don't exist
    IF NOT EXISTS (SELECT 1 FROM pg_enum e JOIN pg_type t ON e.enumtypid = t.oid WHERE t.typname = 'project_status' AND e.enumlabel = 'eligibility_review_requested') THEN
        ALTER TYPE project_status ADD VALUE 'eligibility_review_requested';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_enum e JOIN pg_type t ON e.enumtypid = t.oid WHERE t.typname = 'project_status' AND e.enumlabel = 'eligibility_review_submitted') THEN
        ALTER TYPE project_status ADD VALUE 'eligibility_review_submitted';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_enum e JOIN pg_type t ON e.enumtypid = t.oid WHERE t.typname = 'project_status' AND e.enumlabel = 'survey_requested') THEN
        ALTER TYPE project_status ADD VALUE 'survey_requested';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_enum e JOIN pg_type t ON e.enumtypid = t.oid WHERE t.typname = 'project_status' AND e.enumlabel = 'survey_completed') THEN
        ALTER TYPE project_status ADD VALUE 'survey_completed';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_enum e JOIN pg_type t ON e.enumtypid = t.oid WHERE t.typname = 'project_status' AND e.enumlabel = 'positioning_completed') THEN
        ALTER TYPE project_status ADD VALUE 'positioning_completed';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_enum e JOIN pg_type t ON e.enumtypid = t.oid WHERE t.typname = 'project_status' AND e.enumlabel = 'architect_engaged') THEN
        ALTER TYPE project_status ADD VALUE 'architect_engaged';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_enum e JOIN pg_type t ON e.enumtypid = t.oid WHERE t.typname = 'project_status' AND e.enumlabel = 'planning_application_submitted') THEN
        ALTER TYPE project_status ADD VALUE 'planning_application_submitted';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_enum e JOIN pg_type t ON e.enumtypid = t.oid WHERE t.typname = 'project_status' AND e.enumlabel = 'planning_decision_requested') THEN
        ALTER TYPE project_status ADD VALUE 'planning_decision_requested';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_enum e JOIN pg_type t ON e.enumtypid = t.oid WHERE t.typname = 'project_status' AND e.enumlabel = 'planning_decision_received') THEN
        ALTER TYPE project_status ADD VALUE 'planning_decision_received';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_enum e JOIN pg_type t ON e.enumtypid = t.oid WHERE t.typname = 'project_status' AND e.enumlabel = 'decision_notice_uploaded') THEN
        ALTER TYPE project_status ADD VALUE 'decision_notice_uploaded';
    END IF;
END $$;

-- Update document category enum to include new categories
DO $$
BEGIN
    -- Add new document category enum values
    IF NOT EXISTS (SELECT 1 FROM pg_enum e JOIN pg_type t ON e.enumtypid = t.oid WHERE t.typname = 'document_category' AND e.enumlabel = 'survey_cad') THEN
        ALTER TYPE document_category ADD VALUE 'survey_cad';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_enum e JOIN pg_type t ON e.enumtypid = t.oid WHERE t.typname = 'document_category' AND e.enumlabel = 'survey_pdf') THEN
        ALTER TYPE document_category ADD VALUE 'survey_pdf';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_enum e JOIN pg_type t ON e.enumtypid = t.oid WHERE t.typname = 'document_category' AND e.enumlabel = 'positioning_drawings_cad') THEN
        ALTER TYPE document_category ADD VALUE 'positioning_drawings_cad';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_enum e JOIN pg_type t ON e.enumtypid = t.oid WHERE t.typname = 'positioning_drawings_pdf') THEN
        ALTER TYPE document_category ADD VALUE 'positioning_drawings_pdf';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_enum e JOIN pg_type t ON e.enumtypid = t.oid WHERE t.typname = 'positioning_documentation') THEN
        ALTER TYPE document_category ADD VALUE 'positioning_documentation';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_enum e JOIN pg_type t ON e.enumtypid = t.oid WHERE t.typname = 'planning_application') THEN
        ALTER TYPE document_category ADD VALUE 'planning_application';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_enum e JOIN pg_type t ON e.enumtypid = t.oid WHERE t.typname = 'planning_decision_notice') THEN
        ALTER TYPE document_category ADD VALUE 'planning_decision_notice';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_enum e JOIN pg_type t ON e.enumtypid = t.oid WHERE t.typname = 'planning_pa_reference') THEN
        ALTER TYPE document_category ADD VALUE 'planning_pa_reference';
    END IF;
END $$;

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_projects_planning_reference ON projects(planning_reference);
CREATE INDEX IF NOT EXISTS idx_projects_status ON projects(status);
CREATE INDEX IF NOT EXISTS idx_projects_tenant_status ON projects(tenant_id, status);

-- Add comments for documentation
COMMENT ON COLUMN projects.planning_reference IS 'Planning Application reference number';
COMMENT ON COLUMN projects.survey_requested_date IS 'Date when survey was requested from third party';
COMMENT ON COLUMN projects.positioning_completed_date IS 'Date when Faces completed shelter positioning';
COMMENT ON COLUMN projects.planning_submitted_date IS 'Date when Planning Application was submitted';
COMMENT ON COLUMN projects.planning_decision_date IS 'Date when Planning Authority decision was received';
