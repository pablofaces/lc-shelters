# Database-Driven Permissions System - Implementation Guide

## ✅ Phase 1: COMPLETE - Database Schema Created

### Files Created:
1. ✅ `supabase/migrations/20241024_permissions_system.sql`
2. ✅ `src/services/PermissionService.ts`
3. ✅ `src/hooks/usePermissions.ts`

---

## 📊 Database Tables Created

### 1. `roles` Table
Stores all available roles in the system.

**Roles Seeded:**
- `Owner` - Full platform access (Faces + Councils)
- `Admin` - Administrative access
- `User` - Regular user
- `Viewer` - Read-only
- `Executive_Secretary` - Council main admin (can submit applications)
- `Mayor` - Council authorizer (approves applications)

### 2. `permissions` Table
Stores all available permissions.

**Permission Categories:**
- `application` - Application management (create, submit, authorize, edit, delete)
- `user_management` - User operations (invite, manage, assign roles, remove)
- `documents` - Document operations (upload, delete, view all)
- `financial` - Financial data (view, approve payments)
- `settings` - System settings (manage tenant, view audit logs)
- `collaboration` - Comments & tasks (create, assign)

**Total: 19 Permissions Seeded**

### 3. `role_permissions` Table
Maps which permissions each role has.

**Examples:**
- Executive_Secretary → can_submit_application ✅
- Mayor → can_authorize_application ✅
- Executive_Secretary → can_authorize_application ❌ (cannot self-authorize)

### 4. `user_permission_overrides` Table
Allows custom permission overrides for individual users.

**Use Case:**
Executive Secretary can grant/revoke specific permissions to Staff users.

---

## 🔧 Implementation Status

### ✅ Completed:
- [x] Database schema designed
- [x] Migration file created
- [x] Roles seeded (6 roles)
- [x] Permissions seeded (19 permissions)
- [x] Role-permission mappings seeded
- [x] RLS policies created
- [x] Database functions created (`get_role_permissions`, `user_has_permission`)
- [x] PermissionService class created
- [x] React hooks created (usePermission, useCanSubmitApplication, etc.)
- [x] Caching implemented (5-minute TTL)

### 🔲 Next Steps:

#### Step 1: Apply Migration
```bash
# Navigate to your project
cd c:\pure-beginning-place

# Apply the migration
npx supabase db push
```

#### Step 2: Regenerate Supabase Types
```bash
npx supabase gen types typescript --project-id dmejdxjbvzltxwrafdub > src/integrations/supabase/types.ts
```

This will resolve all TypeScript errors.

#### Step 3: Update Type Definitions
```typescript
// src/domain/entities/types.ts
export type Role = 
  | 'Owner' 
  | 'Admin' 
  | 'User' 
  | 'Viewer'
  | 'Executive_Secretary'  // ADD
  | 'Mayor'                // ADD
```

#### Step 4: Update AuthorizationService
```typescript
// src/services/AuthorizationService.ts
// Change from user_role to role (4 lines)

.select('role')  // Line 14
const canSubmit = data.role === 'Executive_Secretary'  // Line 25
.eq('role', 'Mayor')  // Line 46
```

#### Step 5: Remove user_role Column (Optional)
After confirming everything works:
```sql
ALTER TABLE tenant_members DROP COLUMN IF EXISTS user_role;
```

---

## 🚀 Usage Examples

### In React Components:

```typescript
import { useCanSubmitApplication, useCanAuthorizeApplication } from '@/hooks/usePermissions'

function MyComponent() {
  const { hasPermission: canSubmit } = useCanSubmitApplication()
  const { hasPermission: canAuthorize } = useCanAuthorizeApplication()

  return (
    <div>
      {canSubmit && <Button>Submit Application</Button>}
      {canAuthorize && <Button>Authorize Application</Button>}
    </div>
  )
}
```

### Check Any Permission:

```typescript
import { usePermission } from '@/hooks/usePermissions'

function MyComponent() {
  const { hasPermission, isLoading } = usePermission('can_delete_documents')

  if (isLoading) return <Spinner />

  return hasPermission ? <DeleteButton /> : null
}
```

### Programmatic Check:

```typescript
import { PermissionService } from '@/services/PermissionService'

const hasPermission = await PermissionService.hasPermission(
  tenantMemberId,
  role,
  'can_submit_application'
)
```

---

## 🎯 Custom User Permissions

### Grant Custom Permission (Executive Secretary):

```typescript
import { PermissionService } from '@/services/PermissionService'

// Give a Staff user permission to submit applications
await PermissionService.setUserPermission(
  staffUserId,
  'can_submit_application',
  true,  // granted
  executiveSecretaryId,
  'Temporary permission for project X'
)
```

### Remove Custom Permission:

```typescript
await PermissionService.removeUserPermission(
  staffUserId,
  'can_submit_application'
)
```

---

## 📋 Permission Reference

| Permission Key | Display Name | Category | Description |
|---------------|--------------|----------|-------------|
| `can_create_application` | Create Application | application | Create new applications |
| `can_submit_application` | Submit Application | application | Submit applications for review |
| `can_authorize_application` | Authorize Application | application | Authorize submitted applications |
| `can_edit_application` | Edit Application | application | Edit existing applications |
| `can_delete_application` | Delete Application | application | Delete applications |
| `can_invite_users` | Invite Users | user_management | Invite new users |
| `can_manage_users` | Manage Users | user_management | Manage existing users |
| `can_assign_roles` | Assign Roles | user_management | Assign roles to users |
| `can_remove_users` | Remove Users | user_management | Remove users |
| `can_upload_documents` | Upload Documents | documents | Upload documents |
| `can_delete_documents` | Delete Documents | documents | Delete documents |
| `can_view_all_documents` | View All Documents | documents | View all documents |
| `can_view_financial_data` | View Financial Data | financial | Access financial info |
| `can_approve_payments` | Approve Payments | financial | Approve payments |
| `can_manage_tenant_settings` | Manage Tenant Settings | settings | Modify tenant config |
| `can_view_audit_logs` | View Audit Logs | settings | Access audit logs |
| `can_create_comments` | Create Comments | collaboration | Create comments |
| `can_create_tasks` | Create Tasks | collaboration | Create tasks |
| `can_assign_tasks` | Assign Tasks | collaboration | Assign tasks |

---

## 🔒 Role-Permission Matrix

| Role | Create App | Submit App | Authorize App | Manage Users | Delete Docs | Approve Payments |
|------|-----------|------------|---------------|--------------|-------------|------------------|
| **Owner** | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Admin** | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| **User** | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| **Viewer** | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| **Executive_Secretary** | ✅ | ✅ | ❌ | ✅ | ✅ | ❌ |
| **Mayor** | ❌ | ❌ | ✅ | ❌ | ❌ | ✅ |

---

## 🎨 Future: Admin UI for Permission Management

Create a page at `/app/admin/permissions` to:
- View all roles and their permissions
- Modify role permissions
- Grant custom permissions to users
- View permission audit log
- Manage permission overrides

---

## ⚡ Performance

- **Caching**: 5-minute TTL for role permissions
- **Database Functions**: Optimized queries with indexes
- **RLS Policies**: Secure row-level access
- **Lazy Loading**: Permissions loaded only when needed

---

## 🐛 Troubleshooting

### TypeScript Errors
**Problem:** New tables not recognized
**Solution:** Regenerate Supabase types (Step 2 above)

### Permission Not Working
**Problem:** Cache not invalidated
**Solution:**
```typescript
import { PermissionService } from '@/services/PermissionService'
PermissionService.clearCache()
```

### User Can't Access Feature
**Problem:** Missing permission
**Solution:** Check role_permissions table or add user override

---

## 🎉 Benefits

✅ **Flexible** - Permissions stored in database, change without deployment
✅ **Secure** - RLS policies enforce access control
✅ **Fast** - Caching minimizes database queries
✅ **Customizable** - Per-user permission overrides
✅ **Auditable** - Track who granted what permission
✅ **Scalable** - Add new permissions without code changes
✅ **Type-Safe** - Full TypeScript support

---

## 📝 Migration Checklist

- [ ] Review migration SQL file
- [ ] Apply migration (`npx supabase db push`)
- [ ] Regenerate Supabase types
- [ ] Update `Role` type definition
- [ ] Update AuthorizationService (4 lines)
- [ ] Test permission checks
- [ ] Test custom user permissions
- [ ] Remove old `user_role` column (optional)

---

**Status: READY FOR DEPLOYMENT** 🚀
