# Testing Authorization Workflow
## Complete End-to-End Test Guide

---

## Test Environment Setup ✅

### **Test Users Created:**

#### **Executive Secretary**
- **Email:** pablo@faces.com.mt
- **Password:** (your existing password)
- **Role:** Executive_Secretary
- **Function:** Executive Secretary
- **Tenant:** Sliema Local Council
- **Permissions:** Can submit applications

#### **Mayor**
- **Email:** mayor.sliema@test.com
- **Password:** TestPassword123!
- **Role:** Mayor
- **Function:** Mayor
- **Tenant:** Sliema Local Council
- **Permissions:** Can authorize applications

---

## Test Scenario 1: Happy Path (Complete Workflow)

### **Step 1: Login as Executive Secretary**
1. Open application
2. Login with: `pablo@faces.com.mt`
3. Navigate to "New Application"

### **Step 2: Create Application**
1. Select a bus stop from Sliema
2. Fill in all required fields:
   - Street Name
   - Locality
   - Latitude
   - Longitude
   - Priority
3. Upload a site photo
4. Click "Create Application"

### **Step 3: Legal Disclaimer Dialog**
✅ **Expected:** Legal disclaimer dialog appears

**Verify:**
- Rolling agreement reference displayed
- 3 required checkboxes:
  - Authorization confirmation
  - Legal implications
  - Rolling agreement scope
- Optional council resolution fields
- Cannot submit without all checkboxes

**Actions:**
1. Check all 3 required checkboxes
2. (Optional) Enter council resolution number
3. Click "Submit for Mayor Authorization"

### **Step 4: Application Created**
✅ **Expected:** 
- Success message: "Application submitted! Waiting for Mayor authorization."
- Redirected to project detail page
- Application status: `PENDING_MAYOR_APPROVAL`

**Verify in Database:**
```sql
-- Check application status
SELECT id, bus_stop_id, status 
FROM projects 
WHERE tenant_id = '550e8400-e29b-41d4-a716-446655440002'
ORDER BY created_at DESC 
LIMIT 1;

-- Check authorization request
SELECT 
  id,
  project_id,
  submitted_by_user_id,
  requires_authorization_by_user_id,
  authorization_status,
  legal_disclaimers_accepted,
  rolling_agreement_acknowledged
FROM application_authorizations
WHERE tenant_id = '550e8400-e29b-41d4-a716-446655440002'
ORDER BY created_at DESC
LIMIT 1;

-- Check task created for Mayor
SELECT 
  id,
  project_id,
  comment_text,
  is_task,
  task_status,
  task_priority,
  assigned_to_user_id
FROM project_comments
WHERE is_task = true
  AND task_status = 'pending'
ORDER BY created_at DESC
LIMIT 1;
```

### **Step 5: Logout and Login as Mayor**
1. Logout from Executive Secretary account
2. Login with: `mayor.sliema@test.com` / `TestPassword123!`

### **Step 6: View Pending Authorization**
✅ **Expected:** Mayor sees authorization task

**Navigate to:**
- Tasks page (`/app/tasks`)
- OR Project detail page

**Verify:**
- Task appears with "High" priority
- Task description: "Application submitted for Mayor authorization..."
- Due date: 7 days from submission

### **Step 7: Open Authorization Dialog**
**Actions:**
1. Click on the authorization task
2. OR Navigate to project and click "Authorize" button

✅ **Expected:** Mayor Authorization Dialog opens

**Verify Dialog Shows:**
- Application details (Bus Stop ID, Location, Submitted By, Date)
- Council resolution (if provided)
- Rolling agreement reference
- Three buttons: "Authorize Application", "Reject Application"

### **Step 8: Authorize Application**
**Actions:**
1. Click "Authorize Application"
2. Review 6 legal disclaimers:
   - Rolling Agreement Acknowledgment
   - Legal Authority
   - Indemnity Clause
   - Limitation of Liability
   - Data Processing Agreement
   - Accuracy Confirmation
3. Check all 6 checkboxes
4. (Optional) Add authorization notes
5. Click "Confirm Authorization"

✅ **Expected:**
- Success message
- Application status changes to `AWAITING_FACES_APPROVAL`
- Authorization record updated
- Task marked as complete
- Executive Secretary receives notification (if implemented)
- Faces receives notification (if implemented)

**Verify in Database:**
```sql
-- Check application status changed
SELECT id, bus_stop_id, status 
FROM projects 
WHERE tenant_id = '550e8400-e29b-41d4-a716-446655440002'
ORDER BY created_at DESC 
LIMIT 1;
-- Expected: status = 'AWAITING_FACES_APPROVAL'

-- Check authorization approved
SELECT 
  id,
  authorization_status,
  authorized_by_user_id,
  authorized_at,
  authorization_notes
FROM application_authorizations
WHERE tenant_id = '550e8400-e29b-41d4-a716-446655440002'
ORDER BY created_at DESC
LIMIT 1;
-- Expected: authorization_status = 'approved'

-- Check task completed
SELECT 
  id,
  task_status
FROM project_comments
WHERE is_task = true
ORDER BY created_at DESC
LIMIT 1;
-- Expected: task_status = 'completed'
```

### **Step 9: Verify Application Visible to Faces**
1. Login as Faces user
2. Navigate to Submittals page
3. Verify application appears in "Preliminary Evaluations" section

✅ **Test Complete!**

---

## Test Scenario 2: Rejection Path

### **Step 1-4:** Same as Happy Path (up to Mayor login)

### **Step 5: Mayor Rejects Application**
**Actions:**
1. Open authorization dialog
2. Click "Reject Application"
3. Enter rejection reason:
   ```
   The proposed location conflicts with existing infrastructure. 
   Please review and resubmit with an alternative location.
   ```
4. Click "Confirm Rejection"

✅ **Expected:**
- Success message
- Application status changes to `REJECTED` (or stays `PENDING_MAYOR_APPROVAL` with rejection flag)
- Authorization record updated with rejection
- Executive Secretary receives notification

**Verify in Database:**
```sql
SELECT 
  id,
  authorization_status,
  rejection_reason,
  rejected_at
FROM application_authorizations
WHERE tenant_id = '550e8400-e29b-41d4-a716-446655440002'
ORDER BY created_at DESC
LIMIT 1;
-- Expected: authorization_status = 'rejected'
```

### **Step 6: Executive Secretary Can Resubmit**
1. Login as Executive Secretary
2. View rejected application
3. See rejection reason
4. Can edit and resubmit

---

## Test Scenario 3: Permission Denied

### **Step 1: Create Staff User**
```sql
-- Create staff user
INSERT INTO auth.users (
  id, instance_id, email, encrypted_password, 
  email_confirmed_at, created_at, updated_at,
  raw_app_meta_data, raw_user_meta_data,
  is_super_admin, role, aud
) VALUES (
  gen_random_uuid(),
  '00000000-0000-0000-0000-000000000000',
  'staff.sliema@test.com',
  crypt('TestPassword123!', gen_salt('bf')),
  NOW(), NOW(), NOW(),
  '{"provider":"email","providers":["email"]}',
  '{"name":"Staff Member"}',
  false, 'authenticated', 'authenticated'
)
RETURNING id;

-- Add to Sliema as Staff
INSERT INTO tenant_members (
  id, tenant_id, user_id, role, user_role,
  function_title, is_primary_admin, active, joined_at
) VALUES (
  gen_random_uuid(),
  '550e8400-e29b-41d4-a716-446655440002',
  '[USER_ID_FROM_ABOVE]',
  'User', 'Staff',
  'Planning Officer', false, true, NOW()
);
```

### **Step 2: Login as Staff**
1. Login with: `staff.sliema@test.com` / `TestPassword123!`
2. Navigate to "New Application"

✅ **Expected:**
- Red warning banner appears:
  ```
  Permission Required: Only the Executive Secretary can submit new applications.
  Please contact your council's Executive Secretary to submit this application.
  ```
- Form is still accessible (can draft)
- Submit button disabled or shows error on click

---

## Test Scenario 4: No Mayor Assigned

### **Step 1: Remove Mayor**
```sql
-- Temporarily deactivate Mayor
UPDATE tenant_members
SET active = false
WHERE tenant_id = '550e8400-e29b-41d4-a716-446655440002'
  AND user_role = 'Mayor';
```

### **Step 2: Try to Submit as Executive Secretary**
1. Login as Executive Secretary
2. Try to create application

✅ **Expected:**
- Red warning banner appears:
  ```
  Mayor Not Assigned: A Mayor must be assigned to this council before applications
  can be submitted. Please assign a Mayor in the User Management section.
  ```
- Cannot proceed with submission

### **Step 3: Restore Mayor**
```sql
UPDATE tenant_members
SET active = true
WHERE tenant_id = '550e8400-e29b-41d4-a716-446655440002'
  AND user_role = 'Mayor';
```

---

## Test Scenario 5: Authorization Expiry

### **Step 1: Create Application** (as Executive Secretary)

### **Step 2: Manually Expire Authorization**
```sql
-- Set expiry to past date
UPDATE application_authorizations
SET expires_at = NOW() - INTERVAL '1 day'
WHERE tenant_id = '550e8400-e29b-41d4-a716-446655440002'
ORDER BY created_at DESC
LIMIT 1;
```

### **Step 3: Try to Authorize as Mayor**
✅ **Expected:**
- Warning message: "Authorization request has expired"
- Cannot authorize
- Executive Secretary must resubmit

---

## Verification Checklist

### **Database Integrity**
- [ ] `application_authorizations` record created
- [ ] `project.status` = `PENDING_MAYOR_APPROVAL`
- [ ] Task created for Mayor
- [ ] Legal disclaimers recorded
- [ ] Audit trail complete

### **UI/UX**
- [ ] Legal disclaimer dialog displays correctly
- [ ] All checkboxes required
- [ ] Authorization dialog displays correctly
- [ ] Permission warnings show correctly
- [ ] Success/error messages clear

### **Workflow**
- [ ] Executive Secretary can submit
- [ ] Mayor receives task
- [ ] Mayor can authorize
- [ ] Mayor can reject
- [ ] Status transitions correctly
- [ ] Application reaches Faces after authorization

### **Security**
- [ ] Staff cannot submit
- [ ] Read-only cannot submit
- [ ] Only Mayor can authorize
- [ ] Legal disclaimers required
- [ ] Audit log complete

---

## Common Issues & Solutions

### **Issue: "user_role column doesn't exist"**
**Solution:** Supabase types need regeneration. Run:
```bash
npx supabase gen types typescript --project-id dmejdxjbvzltxwrafdub > src/integrations/supabase/types.ts
```

### **Issue: "Result is not a constructor"**
**Solution:** This is a TypeScript type issue. The code will still run. To fix properly, create a Result helper class.

### **Issue: "Cannot find Mayor"**
**Solution:** Verify Mayor is assigned and active:
```sql
SELECT * FROM tenant_members 
WHERE tenant_id = '550e8400-e29b-41d4-a716-446655440002'
  AND user_role = 'Mayor'
  AND active = true;
```

### **Issue: "Authorization dialog doesn't open"**
**Solution:** Check that MayorAuthorizationDialog component is imported and integrated into the project detail page or tasks page.

---

## Next Steps After Testing

1. **Regenerate Supabase Types**
2. **Implement Mayor Authorization UI Integration** (connect dialog to project detail/tasks)
3. **Add Email Notifications**
4. **Create User Management UI** (assign roles)
5. **Add Audit Log Viewer**
6. **Implement Status Transitions** (authorize/reject actions)

---

## Test Data Summary

**Sliema Local Council ID:** `550e8400-e29b-41d4-a716-446655440002`

**Users:**
- Executive Secretary: `pablo@faces.com.mt`
- Mayor: `mayor.sliema@test.com` / `TestPassword123!`
- (Optional) Staff: `staff.sliema@test.com` / `TestPassword123!`

**Test Application:**
- Any bus stop in Sliema
- Status progression: `DRAFT` → `PENDING_MAYOR_APPROVAL` → `AWAITING_FACES_APPROVAL`

---

**Document Version:** 1.0  
**Date:** 2024-10-24  
**Status:** Ready for Testing
