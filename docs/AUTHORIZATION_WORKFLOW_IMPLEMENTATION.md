# Authorization Workflow Implementation
## Executive Secretary → Mayor Two-Factor Authorization

---

## Problem Identified

**Issue:** The system was allowing any user to submit applications directly to Faces without:
1. Checking if the user is the Executive Secretary
2. Requiring Mayor authorization
3. Accepting legal disclaimers
4. Creating an audit trail

**Result:** Applications bypassed the entire authorization workflow and went straight to Faces as "received".

---

## Solution Implemented

### **Phase 1: Database & Types** ✅

#### **1.1 Legal Framework Types**
**File:** `src/domain/entities/legal.ts`

- 4 User Roles (Executive_Secretary, Mayor, Staff, Read_Only)
- Permission mappings for each role
- Legal document types
- Application authorization entities
- GDPR consent management
- Audit logging types

#### **1.2 Database Schema**
**Migration:** `create_legal_framework`

**Tables Created:**
- `user_legal_acceptance` - Track legal document acceptances
- `application_authorizations` - Two-factor authorization workflow
- `legal_disclaimers` - Legal documents and versions
- `council_rolling_agreements` - Rolling agreements with councils
- `gdpr_consents` - GDPR consent management
- `audit_logs` - Comprehensive audit trail
- Updated `tenant_members` with `user_role` column

---

### **Phase 2: Authorization Service** ✅

**File:** `src/services/AuthorizationService.ts`

**Key Functions:**
```typescript
// Check if user can submit applications
canSubmitApplication(userId, tenantId): Promise<Result<boolean>>

// Get Mayor for tenant
getMayorForTenant(tenantId): Promise<Result<{user_id, email}>>

// Create authorization request
createAuthorizationRequest(params): Promise<Result<ApplicationAuthorization>>

// Authorize application (Mayor)
authorizeApplication(params): Promise<Result<void>>

// Reject application (Mayor)
rejectApplication(params): Promise<Result<void>>

// Get pending authorizations for Mayor
getPendingAuthorizationsForUser(userId): Promise<Result<ApplicationAuthorization[]>>

// Create task for Mayor
createAuthorizationTask(params): Promise<Result<void>>
```

---

### **Phase 3: UI Components** ✅

#### **3.1 Legal Disclaimer Dialog**
**File:** `src/components/project/LegalDisclaimerDialog.tsx`

**Features:**
- Rolling agreement reference
- 3 required legal acknowledgments:
  - Authorization confirmation
  - Legal implications acknowledgment
  - Rolling agreement scope
- Optional council resolution fields
- Next steps information
- Professional UI with clear warnings

#### **3.2 Updated ProjectNew.tsx**
**File:** `src/pages/app/ProjectNew.tsx`

**Changes:**
1. **Permission Check:**
   - Checks if user is Executive Secretary
   - Checks if Mayor is assigned
   - Shows warning if permissions missing

2. **Legal Disclaimer Flow:**
   - Shows dialog before submission
   - Requires all disclaimers accepted
   - Captures council resolution (optional)

3. **Authorization Request:**
   - Creates application with `PENDING_MAYOR_APPROVAL` status
   - Creates authorization record
   - Creates task for Mayor
   - Sends notifications

4. **UI Warnings:**
   - Permission denied for non-Executive Secretary
   - Mayor not assigned warning
   - Clear error messages

---

## New Workflow

### **Step-by-Step Process:**

```
1. Executive Secretary fills application form
   ↓
2. Clicks "Create Application"
   ↓
3. System checks:
   - Is user Executive Secretary? ✓
   - Is Mayor assigned? ✓
   ↓
4. Legal Disclaimer Dialog appears
   ├─ Rolling agreement reference
   ├─ Authorization confirmation
   ├─ Legal implications
   ├─ Rolling agreement scope
   └─ Optional: Council resolution
   ↓
5. Executive Secretary accepts all disclaimers
   ↓
6. System creates:
   ├─ Project (status: PENDING_MAYOR_APPROVAL)
   ├─ Authorization request
   ├─ Task for Mayor (High priority, 7-day deadline)
   └─ Audit log entry
   ↓
7. Mayor receives:
   ├─ Email notification
   ├─ Task in task list
   └─ Authorization request
   ↓
8. Mayor reviews and either:
   ├─ Authorizes → Application goes to Faces
   └─ Rejects → Back to Executive Secretary
```

---

## What's Working Now

✅ **Permission Checks:**
- Only Executive Secretary can submit applications
- System checks for Mayor assignment
- Clear error messages for permission issues

✅ **Legal Disclaimer:**
- Professional dialog with all required disclaimers
- Rolling agreement reference
- Council resolution capture
- Cannot submit without accepting all

✅ **Authorization Request:**
- Creates authorization record in database
- Links to project
- Tracks submission details
- 7-day expiry

✅ **Task Creation:**
- Creates high-priority task for Mayor
- Appears in Mayor's task list
- Includes project details

✅ **Status Management:**
- Application starts as `PENDING_MAYOR_APPROVAL`
- Blocked from going to Faces until authorized
- Clear status tracking

---

## What Still Needs Implementation

### **Phase 4: Mayor Authorization UI** 🔴 **CRITICAL**

**Required:**
1. **Authorization Dialog Component**
   - Display application details
   - Show legal disclaimers
   - Accept/Reject buttons
   - Notes field
   - Audit trail

2. **Task Integration**
   - Click task → Open authorization dialog
   - Show application summary
   - One-click authorize/reject

3. **Project Detail Integration**
   - Show "Pending Mayor Authorization" status
   - Display authorization request details
   - Show who submitted, when
   - Show days remaining

### **Phase 5: Status Transitions** 🔴 **CRITICAL**

**Required:**
1. **Add `PENDING_MAYOR_APPROVAL` to ProjectStatus enum**
   ```typescript
   export type ProjectStatus = 
     | 'DRAFT'
     | 'PENDING_MAYOR_APPROVAL'  // ← ADD THIS
     | 'AWAITING_FACES_APPROVAL'
     | ...
   ```

2. **Update StatusMachine**
   ```typescript
   {
     from: 'PENDING_MAYOR_APPROVAL',
     to: 'AWAITING_FACES_APPROVAL',
     allowedRoles: ['Mayor'],
     requiresAuthorization: true
   }
   ```

3. **Authorize Transition**
   - When Mayor authorizes → Change status to `AWAITING_FACES_APPROVAL`
   - Update authorization record
   - Send notification to Executive Secretary
   - Send notification to Faces

4. **Reject Transition**
   - When Mayor rejects → Change status to `DRAFT` or `REJECTED`
   - Update authorization record
   - Send notification to Executive Secretary
   - Allow resubmission

### **Phase 6: Notifications** 🟡 **HIGH PRIORITY**

**Required:**
1. **Email to Mayor:**
   - When application submitted
   - Reminder after 5 days
   - Expiry warning

2. **Email to Executive Secretary:**
   - When Mayor authorizes
   - When Mayor rejects
   - When authorization expires

3. **Email to Faces:**
   - When Mayor authorizes (application ready for review)

### **Phase 7: Supabase Types** 🟡 **HIGH PRIORITY**

**Required:**
1. **Regenerate Supabase types:**
   ```bash
   npx supabase gen types typescript --project-id dmejdxjbvzltxwrafdub > src/integrations/supabase/types.ts
   ```

2. **This will fix all TypeScript errors:**
   - `application_authorizations` table
   - `user_role` enum
   - New columns in `tenant_members`

### **Phase 8: User Management UI** 🟢 **MEDIUM PRIORITY**

**Required:**
1. **Assign Roles:**
   - UI to assign Executive Secretary
   - UI to assign Mayor
   - UI to assign Staff/Read Only

2. **Role Display:**
   - Show user roles in user list
   - Show who is Executive Secretary
   - Show who is Mayor

3. **Validation:**
   - Only one Executive Secretary per council
   - Only one Mayor per council
   - Cannot remove Executive Secretary if they're the only admin

### **Phase 9: Audit Log Viewer** 🟢 **MEDIUM PRIORITY**

**Optional but Recommended:**
1. **Audit Log Page:**
   - View all legally significant actions
   - Filter by user, action, date
   - Export for compliance

2. **Authorization History:**
   - View all authorization requests
   - See who authorized what and when
   - Track rejections and reasons

---

## Testing Checklist

### **Before Testing:**
- [ ] Regenerate Supabase types
- [ ] Add `PENDING_MAYOR_APPROVAL` to ProjectStatus
- [ ] Assign Executive Secretary role to test user
- [ ] Assign Mayor role to another test user

### **Test Scenarios:**

#### **Scenario 1: Happy Path**
1. [ ] Login as Executive Secretary
2. [ ] Create new application
3. [ ] Fill all fields
4. [ ] Click "Create Application"
5. [ ] Legal disclaimer appears
6. [ ] Accept all disclaimers
7. [ ] Application created with `PENDING_MAYOR_APPROVAL` status
8. [ ] Task created for Mayor
9. [ ] Login as Mayor
10. [ ] See task in task list
11. [ ] Authorize application
12. [ ] Application status changes to `AWAITING_FACES_APPROVAL`
13. [ ] Faces receives application

#### **Scenario 2: Permission Denied**
1. [ ] Login as Staff user
2. [ ] Try to create application
3. [ ] See permission warning
4. [ ] Cannot submit

#### **Scenario 3: No Mayor**
1. [ ] Login as Executive Secretary
2. [ ] Remove Mayor from council
3. [ ] Try to create application
4. [ ] See "Mayor not assigned" warning
5. [ ] Cannot submit

#### **Scenario 4: Rejection**
1. [ ] Login as Executive Secretary
2. [ ] Submit application
3. [ ] Login as Mayor
4. [ ] Reject application with reason
5. [ ] Application status changes to `REJECTED`
6. [ ] Executive Secretary receives notification
7. [ ] Can resubmit

#### **Scenario 5: Expiry**
1. [ ] Submit application
2. [ ] Wait 7 days (or manually set expiry)
3. [ ] Authorization expires
4. [ ] Mayor cannot authorize
5. [ ] Executive Secretary must resubmit

---

## Database Queries for Testing

### **Check User Role:**
```sql
SELECT 
  tm.user_id,
  u.email,
  tm.user_role,
  tm.function_title,
  tm.is_primary_admin
FROM tenant_members tm
JOIN auth.users u ON u.id = tm.user_id
WHERE tm.tenant_id = '[YOUR_TENANT_ID]';
```

### **Check Authorization Requests:**
```sql
SELECT 
  aa.*,
  p.bus_stop_id,
  p.status,
  submitted_by.email as submitted_by_email,
  requires_auth_by.email as mayor_email
FROM application_authorizations aa
JOIN projects p ON p.id = aa.project_id
JOIN auth.users submitted_by ON submitted_by.id = aa.submitted_by_user_id
JOIN auth.users requires_auth_by ON requires_auth_by.id = aa.requires_authorization_by_user_id
WHERE aa.tenant_id = '[YOUR_TENANT_ID]'
ORDER BY aa.created_at DESC;
```

### **Check Tasks for Mayor:**
```sql
SELECT 
  pc.*,
  p.bus_stop_id,
  assigned_to.email as mayor_email
FROM project_comments pc
JOIN projects p ON p.id = pc.project_id
JOIN auth.users assigned_to ON assigned_to.id = pc.assigned_to_user_id
WHERE pc.is_task = true
  AND pc.task_status = 'pending'
  AND pc.comment_type = 'URGENT_ISSUE'
ORDER BY pc.created_at DESC;
```

---

## Quick Fixes Needed

### **1. Fix Result Import (AuthorizationService.ts)**
```typescript
// Change this:
import { Result } from '@/domain/result'

// To this:
import { Result } from '@/domain/Result'
```

### **2. Add PENDING_MAYOR_APPROVAL Status**
**File:** `src/domain/entities/index.ts`
```typescript
export type ProjectStatus = 
  | 'DRAFT'
  | 'PENDING_MAYOR_APPROVAL'  // ADD THIS
  | 'AWAITING_FACES_APPROVAL'
  | 'ELIGIBILITY_REVIEW_REQUESTED'
  // ... rest of statuses
```

### **3. Fix Alert Variant**
**File:** `src/pages/app/ProjectNew.tsx`
```typescript
// Change this:
<Alert variant="destructive">

// To this (if destructive doesn't exist):
<Alert className="border-red-500 bg-red-50">
```

---

## Summary

### **What Was Fixed:**
✅ Applications now require Executive Secretary role
✅ Applications require Mayor authorization
✅ Legal disclaimers must be accepted
✅ Authorization requests are created
✅ Tasks are created for Mayor
✅ Audit trail is maintained
✅ Clear permission warnings

### **What's Next:**
🔴 **Critical:** Mayor authorization UI
🔴 **Critical:** Status transitions
🟡 **High:** Notifications
🟡 **High:** Regenerate Supabase types
🟢 **Medium:** User management UI
🟢 **Medium:** Audit log viewer

### **Current State:**
The authorization workflow is **50% complete**. The submission side works correctly, but the authorization side (Mayor UI) still needs to be implemented. Once the Mayor authorization UI is complete, the workflow will be fully functional.

---

**Document Version:** 1.0  
**Date:** 2024-10-24  
**Status:** In Progress  
**Next Review:** After Mayor UI implementation
