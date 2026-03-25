-- Fix invites table role check constraint to include all valid roles
-- Issue: Executive_Secretary role was being rejected by invites_role_check constraint

-- Drop the existing constraint
ALTER TABLE invites DROP CONSTRAINT IF EXISTS invites_role_check;

-- Add updated constraint with all valid roles including Executive_Secretary
ALTER TABLE invites ADD CONSTRAINT invites_role_check 
CHECK (role IN (
  'Owner',
  'Admin', 
  'User',
  'Viewer',
  'Executive_Secretary',
  'Mayor',
  'Staff'
));

-- Comment for documentation
COMMENT ON CONSTRAINT invites_role_check ON invites IS 
'Ensures invited users are assigned valid system roles including council-specific roles';
