-- Add invitation system fields to tenant_members
-- This enables two-step user invitation: CSV import → Admin invite → User registers

-- Add new columns
ALTER TABLE tenant_members 
ADD COLUMN IF NOT EXISTS invitation_status TEXT DEFAULT 'pending',
ADD COLUMN IF NOT EXISTS invitation_token TEXT,
ADD COLUMN IF NOT EXISTS invitation_sent_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS invitation_expires_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS invitation_clicked_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS registration_completed_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS email TEXT,
ADD COLUMN IF NOT EXISTS title TEXT,
ADD COLUMN IF NOT EXISTS first_name TEXT,
ADD COLUMN IF NOT EXISTS last_name TEXT;

-- Add check constraint for invitation_status
ALTER TABLE tenant_members
DROP CONSTRAINT IF EXISTS tenant_members_invitation_status_check;

ALTER TABLE tenant_members
ADD CONSTRAINT tenant_members_invitation_status_check 
CHECK (invitation_status IN ('pending', 'invited', 'accepted', 'expired', 'cancelled'));

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_tenant_members_invitation_token 
ON tenant_members(invitation_token) 
WHERE invitation_token IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_tenant_members_invitation_status 
ON tenant_members(invitation_status);

CREATE INDEX IF NOT EXISTS idx_tenant_members_email 
ON tenant_members(email) 
WHERE email IS NOT NULL;

-- Add unique constraint on invitation_token
CREATE UNIQUE INDEX IF NOT EXISTS idx_tenant_members_invitation_token_unique 
ON tenant_members(invitation_token) 
WHERE invitation_token IS NOT NULL;

-- Comment on columns
COMMENT ON COLUMN tenant_members.invitation_status IS 'Status of user invitation: pending, invited, accepted, expired, cancelled';
COMMENT ON COLUMN tenant_members.invitation_token IS 'Secure token for magic link registration';
COMMENT ON COLUMN tenant_members.invitation_sent_at IS 'When invitation email was sent';
COMMENT ON COLUMN tenant_members.invitation_expires_at IS 'When invitation expires (7 days from sent_at)';
COMMENT ON COLUMN tenant_members.invitation_clicked_at IS 'When user clicked invitation link';
COMMENT ON COLUMN tenant_members.registration_completed_at IS 'When user completed registration';
COMMENT ON COLUMN tenant_members.email IS 'User email (stored before user_id exists)';
COMMENT ON COLUMN tenant_members.title IS 'User title (Mr/Ms/etc) from CSV import';
COMMENT ON COLUMN tenant_members.first_name IS 'User first name from CSV import';
COMMENT ON COLUMN tenant_members.last_name IS 'User last name from CSV import';
