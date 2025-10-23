import React from 'react';
import { Button, ButtonProps } from '@/components/ui/button';
import { FieldLevelGuard } from '@/components/auth/FieldLevelGuard';

interface AuthorizedButtonProps extends Omit<ButtonProps, 'resource'> {
  requiredPermission?: string;
  allowedRoles?: ('master_admin' | 'tenant_admin' | 'planner' | 'technician')[];
  authResource?: {
    tenant_id?: string | null;
    owner_id?: string;
    assigned_to?: string;
  };
  children: React.ReactNode;
}

export function AuthorizedButton({ 
  requiredPermission, 
  allowedRoles, 
  authResource, 
  children, 
  ...props 
}: AuthorizedButtonProps) {
  return (
    <FieldLevelGuard 
      permission={requiredPermission}
      roles={allowedRoles}
      resource={authResource}
      hideContent={true}
    >
      <Button {...props}>
        {children}
      </Button>
    </FieldLevelGuard>
  );
}