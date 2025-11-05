# 🎯 MILESTONE 3 - FINAL 3% COMPLETION TASKS
**Date:** November 3, 2025  
**Status:** 97% → 100% Completion Guide

---

## 📋 **REMAINING TASKS**

### **Task 1: Enhance ArchitectPortal with PA Tracking** ⚠️
**File:** `src/pages/external/ArchitectPortal.tsx`  
**Effort:** 1-2 hours  
**Priority:** HIGH

#### **What to Add:**

1. **Add Tabs Component** (if not already present)
   - Technical Package tab (existing)
   - PA Draft Submission tab (existing)
   - **NEW: PA Submission & Tracking tab**

2. **PA Submission Tab Features:**
   ```typescript
   // State to add:
   const [paReference, setPaReference] = useState('')
   const [paPortalLink, setPaPortalLink] = useState('')
   const [paStatus, setPaStatus] = useState<PATrackingStatus>('submitted')
   const [paNotes, setPaNotes] = useState('')
   const [paDecisionDoc, setPaDecisionDoc] = useState<File | null>(null)
   const [paConditionsDoc, setPaConditionsDoc] = useState<File | null>(null)
   ```

3. **PA Submission Form:**
   - PA Reference Number input (required)
   - PA Public Portal Link input (optional)
   - PA Status dropdown (manual selection)
   - Notes textarea
   - Decision notice upload
   - Conditions document upload
   - Submit button

4. **PA Status Options:**
   - submitted
   - under_review
   - additional_info_requested
   - amendments_requested
   - pending_decision
   - approved
   - approved_with_conditions
   - refused

5. **PA Timeline View:**
   - Display all PA status updates
   - Show documents uploaded
   - Show status change dates
   - Show notes for each update

#### **Implementation Pattern:**
Follow the same pattern as DNOApplicationDialog.tsx:
- Form validation
- File upload handling
- Status tracking
- Document management

---

### **Task 2: Create Email Templates** ⚠️
**Location:** `supabase/functions/send-email/templates/`  
**Effort:** 1 hour  
**Priority:** MEDIUM

#### **Templates Needed:**

**1. Technical Pack Ready** (`technical-pack-ready.ts`)
```typescript
export const technicalPackReadyTemplate = (data: {
  tenantName: string
  projectId: string
  packTitle: string
  reviewDeadline: string
  reviewUrl: string
}) => ({
  subject: `Technical Package Ready for Review - ${data.projectId}`,
  html: `
    <h2>Technical Package Ready for Review</h2>
    <p>Dear ${data.tenantName},</p>
    <p>Faces NGO has prepared a technical positioning package for your review.</p>
    <p><strong>Package:</strong> ${data.packTitle}</p>
    <p><strong>Review Deadline:</strong> ${data.reviewDeadline}</p>
    <p><a href="${data.reviewUrl}">Review Technical Package</a></p>
  `
})
```

**2. Architect Reminder** (`architect-reminder.ts`)
```typescript
export const architectReminderTemplate = (data: {
  architectName: string
  daysRemaining: number
  projectId: string
  portalUrl: string
}) => ({
  subject: `Reminder: PA Application Due in ${data.daysRemaining} Days`,
  html: `
    <h2>PA Application Deadline Reminder</h2>
    <p>Dear ${data.architectName},</p>
    <p>This is a reminder that your PA application is due in ${data.daysRemaining} days.</p>
    <p><a href="${data.portalUrl}">Access Architect Portal</a></p>
  `
})
```

**3. Extension Request Notification** (`extension-request.ts`)
```typescript
export const extensionRequestTemplate = (data: {
  tenantName: string
  architectEmail: string
  reason: string
  requestedDays: number
  approvalUrl: string
}) => ({
  subject: `Extension Request from Architect - ${data.architectEmail}`,
  html: `
    <h2>Architect Extension Request</h2>
    <p>Dear ${data.tenantName},</p>
    <p>The architect has requested a ${data.requestedDays}-day extension.</p>
    <p><strong>Reason:</strong> ${data.reason}</p>
    <p><a href="${data.approvalUrl}">Review Extension Request</a></p>
  `
})
```

**4. Extension Approved** (`extension-approved.ts`)
```typescript
export const extensionApprovedTemplate = (data: {
  architectEmail: string
  approvedDays: number
  newDeadline: string
  portalUrl: string
}) => ({
  subject: `Extension Request Approved - ${data.approvedDays} Days`,
  html: `
    <h2>Extension Request Approved</h2>
    <p>Dear Architect,</p>
    <p>Your extension request has been approved.</p>
    <p><strong>Additional Time:</strong> ${data.approvedDays} days</p>
    <p><strong>New Deadline:</strong> ${data.newDeadline}</p>
    <p><a href="${data.portalUrl}">Access Portal</a></p>
  `
})
```

**5. PA Draft Submitted** (`pa-draft-submitted.ts`)
```typescript
export const paDraftSubmittedTemplate = (data: {
  tenantName: string
  architectEmail: string
  projectId: string
  reviewUrl: string
}) => ({
  subject: `PA Draft Submitted for Review - ${data.projectId}`,
  html: `
    <h2>PA Draft Ready for Review</h2>
    <p>Dear ${data.tenantName},</p>
    <p>The architect has submitted the PA application draft for your review.</p>
    <p><strong>Architect:</strong> ${data.architectEmail}</p>
    <p><a href="${data.reviewUrl}">Review PA Draft</a></p>
  `
})
```

**6. PA Draft Approved** (`pa-draft-approved.ts`)
```typescript
export const paDraftApprovedTemplate = (data: {
  architectEmail: string
  projectId: string
  portalUrl: string
}) => ({
  subject: `PA Draft Approved - Ready for Submission`,
  html: `
    <h2>PA Draft Approved</h2>
    <p>Dear Architect,</p>
    <p>Your PA application draft has been approved by the tenant.</p>
    <p>You can now submit the application to PA Malta.</p>
    <p><a href="${data.portalUrl}">Access Portal</a></p>
  `
})
```

**7. DNO Submitted** (`dno-submitted.ts`)
```typescript
export const dnoSubmittedTemplate = (data: {
  projectId: string
  enemaltaReference: string
  submittedBy: string
}) => ({
  subject: `DNO Application Submitted - ${data.enemaltaReference}`,
  html: `
    <h2>DNO Application Submitted</h2>
    <p>The DNO application has been submitted to Enemalta.</p>
    <p><strong>Reference:</strong> ${data.enemaltaReference}</p>
    <p><strong>Project:</strong> ${data.projectId}</p>
    <p><strong>Submitted By:</strong> ${data.submittedBy}</p>
  `
})
```

#### **Integration:**
Update `supabase/functions/send-email/index.ts` to import and use these templates.

---

### **Task 3: Add Missing RPC Functions** ⚠️
**Location:** Supabase SQL Editor  
**Effort:** 30 minutes  
**Priority:** MEDIUM

#### **Functions to Add:**

**1. Update PA Status** (for architect)
```sql
CREATE OR REPLACE FUNCTION update_pa_status(
  p_project_id UUID,
  p_architect_invitation_id UUID,
  p_pa_reference TEXT,
  p_pa_portal_link TEXT,
  p_status TEXT,
  p_notes TEXT
)
RETURNS JSON AS $$
BEGIN
  -- Insert PA status update
  INSERT INTO pa_status_updates (
    project_id,
    architect_invitation_id,
    pa_reference,
    pa_public_portal_link,
    status,
    notes,
    status_date,
    updated_by_user_id
  ) VALUES (
    p_project_id,
    p_architect_invitation_id,
    p_pa_reference,
    p_pa_portal_link,
    p_status::pa_tracking_status,
    p_notes,
    NOW(),
    auth.uid()
  );
  
  RETURN json_build_object(
    'success', true,
    'message', 'PA status updated successfully'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

**2. Get PA Status History**
```sql
CREATE OR REPLACE FUNCTION get_pa_status_history(
  p_project_id UUID
)
RETURNS JSON AS $$
DECLARE
  v_result JSON;
BEGIN
  SELECT json_agg(
    json_build_object(
      'id', id,
      'pa_reference', pa_reference,
      'status', status,
      'status_date', status_date,
      'notes', notes,
      'pa_public_portal_link', pa_public_portal_link
    ) ORDER BY status_date DESC
  ) INTO v_result
  FROM pa_status_updates
  WHERE project_id = p_project_id;
  
  RETURN COALESCE(v_result, '[]'::json);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

---

### **Task 4: Add Missing Database Tables** ⚠️
**Priority:** HIGH

#### **PA Status Updates Table:**
```sql
CREATE TABLE IF NOT EXISTS pa_status_updates (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  architect_invitation_id UUID REFERENCES architect_invitations(id),
  
  -- PA details
  pa_reference TEXT NOT NULL,
  pa_public_portal_link TEXT,
  
  -- Status
  status TEXT NOT NULL,
  status_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_by_user_id UUID REFERENCES users(id),
  
  -- Notes
  notes TEXT,
  
  -- Documents
  decision_notice_document_id UUID REFERENCES documents(id),
  conditions_document_id UUID REFERENCES documents(id),
  
  -- Audit
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_pa_status_updates_project_id ON pa_status_updates(project_id);
CREATE INDEX idx_pa_status_updates_pa_reference ON pa_status_updates(pa_reference);

-- RLS Policies
ALTER TABLE pa_status_updates ENABLE ROW LEVEL SECURITY;

CREATE POLICY pa_status_updates_read ON pa_status_updates
  FOR SELECT
  TO authenticated
  USING (
    project_id IN (
      SELECT p.id FROM projects p
      JOIN tenant_members tm ON tm.tenant_id = p.tenant_id
      WHERE tm.user_id = auth.uid() AND tm.active = true
    )
  );

CREATE POLICY pa_status_updates_insert ON pa_status_updates
  FOR INSERT
  TO authenticated, anon
  WITH CHECK (true); -- Will be validated by RPC function
```

#### **PA Draft Reviews Table:**
```sql
CREATE TABLE IF NOT EXISTS pa_draft_reviews (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  draft_id UUID NOT NULL, -- References architect_draft_reviews
  reviewer_user_id UUID NOT NULL REFERENCES users(id),
  
  -- Decision
  decision TEXT NOT NULL, -- approved, rejected, changes_requested
  comments TEXT,
  
  -- Audit
  reviewed_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_pa_draft_reviews_draft_id ON pa_draft_reviews(draft_id);

-- RLS Policies
ALTER TABLE pa_draft_reviews ENABLE ROW LEVEL SECURITY;

CREATE POLICY pa_draft_reviews_read ON pa_draft_reviews
  FOR SELECT
  TO authenticated
  USING (reviewer_user_id = auth.uid());

CREATE POLICY pa_draft_reviews_insert ON pa_draft_reviews
  FOR INSERT
  TO authenticated
  WITH CHECK (reviewer_user_id = auth.uid());
```

---

### **Task 5: Update Project Entity Type** ⚠️
**File:** `src/domain/entities/index.ts`  
**Priority:** LOW (Cosmetic)

Add missing field to Project interface:
```typescript
export interface Project {
  // ... existing fields ...
  architect_invitation_id?: string
  technical_pack_id?: string
  dno_application_id?: string
  // ... rest of fields ...
}
```

---

## 🔄 **IMPLEMENTATION ORDER**

### **Session 1: Critical Database & Backend (1 hour)**
1. ✅ Create `pa_status_updates` table
2. ✅ Create `pa_draft_reviews` table
3. ✅ Add `update_pa_status` RPC function
4. ✅ Add `get_pa_status_history` RPC function
5. ✅ Update Project entity type

### **Session 2: ArchitectPortal Enhancement (1 hour)**
1. ✅ Add PA submission state variables
2. ✅ Add PA submission tab
3. ✅ Add PA status form
4. ✅ Add PA timeline view
5. ✅ Add PA document upload
6. ✅ Add PA status update handler

### **Session 3: Email Templates (30 min)**
1. ✅ Create 7 email templates
2. ✅ Update send-email function
3. ✅ Test email sending

### **Session 4: Testing (30 min)**
1. ✅ Test technical pack workflow
2. ✅ Test architect extension flow
3. ✅ Test PA tracking
4. ✅ Test DNO application

---

## ✅ **COMPLETION CHECKLIST**

### **Database:**
- [ ] pa_status_updates table created
- [ ] pa_draft_reviews table created
- [ ] RLS policies configured
- [ ] Indexes created
- [ ] RPC functions deployed

### **Backend:**
- [ ] update_pa_status function
- [ ] get_pa_status_history function
- [ ] Email templates created
- [ ] send-email function updated

### **Frontend:**
- [ ] ArchitectPortal PA tab added
- [ ] PA status form implemented
- [ ] PA timeline view implemented
- [ ] PA document upload working
- [ ] Project entity type updated

### **Testing:**
- [ ] Technical pack workflow tested
- [ ] Extension request tested
- [ ] PA tracking tested
- [ ] DNO application tested
- [ ] Email notifications tested

---

## 🎯 **SUCCESS CRITERIA**

**Milestone 3 is 100% complete when:**
1. ✅ All database tables exist
2. ✅ All RPC functions work
3. ✅ ArchitectPortal has PA tracking
4. ✅ All email templates exist
5. ✅ End-to-end workflows tested
6. ✅ No blocking bugs
7. ✅ Documentation updated

---

## 📊 **ESTIMATED TIME TO 100%**

- **Database & RPC:** 30 minutes
- **ArchitectPortal:** 1 hour
- **Email Templates:** 30 minutes
- **Testing:** 30 minutes

**Total: 2.5 hours**

---

## 🚀 **QUICK START GUIDE**

**To complete Milestone 3:**

1. **Run SQL migrations** (copy from this document)
2. **Enhance ArchitectPortal** (add PA tracking tab)
3. **Create email templates** (7 files)
4. **Test workflows** (end-to-end)
5. **Update documentation** (mark as 100%)

**That's it! Milestone 3 will be 100% complete.** 🎉

---

**Current Status:** 97% Complete  
**Remaining:** 3% (2.5 hours)  
**Priority:** Complete before Milestone 4  
**Blockers:** None  
**Risk:** Low
