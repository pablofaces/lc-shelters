# PLANNING APPLICATION WORKFLOW - IMPLEMENTATION PLAN
**Version:** 1.0  
**Date:** October 24, 2025  
**Status:** Ready for Implementation

---

## EXECUTIVE SUMMARY

Complete implementation plan for Planning Application workflow from survey completion to PA decision. Includes positioning package system, architect portal with draft review, and PA Malta tracking.

**Timeline:** 10 weeks  
**Effort:** 48 developer-days  
**Dependencies:** Surveyor module complete

---

## WORKFLOW OVERVIEW

```
SURVEY COMPLETE → Faces Positioning → Council Evaluation → 
Architect Engagement → Draft Review → PA Submission → 
PA Tracking → PA Decision
```

---

## DATABASE SCHEMA

### New Tables

**1. architect_invitations**
```sql
CREATE TABLE architect_invitations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id UUID NOT NULL REFERENCES projects(id),
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  architect_firm_name VARCHAR(255) NOT NULL,
  architect_name VARCHAR(255) NOT NULL,
  architect_email VARCHAR(255) NOT NULL,
  architect_phone VARCHAR(50),
  architect_license_number VARCHAR(50),
  invitation_token VARCHAR(255) UNIQUE NOT NULL,
  invited_by UUID NOT NULL REFERENCES auth.users(id),
  invited_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  accessed_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ NOT NULL,
  status VARCHAR(50) NOT NULL DEFAULT 'pending',
  draft_submitted_at TIMESTAMPTZ,
  draft_review_status VARCHAR(50) DEFAULT 'pending',
  revision_number INTEGER DEFAULT 1,
  approved_for_submission_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

**2. planning_applications**
```sql
CREATE TABLE planning_applications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id UUID NOT NULL REFERENCES projects(id),
  pa_reference_number VARCHAR(50) UNIQUE,
  pa_submitted_date DATE,
  current_status VARCHAR(100) NOT NULL DEFAULT 'draft',
  pa_decision_date DATE,
  decision_type VARCHAR(50),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

**3. architect_draft_reviews**
```sql
CREATE TABLE architect_draft_reviews (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  architect_invitation_id UUID NOT NULL REFERENCES architect_invitations(id),
  revision_number INTEGER NOT NULL,
  reviewed_by UUID NOT NULL REFERENCES auth.users(id),
  review_status VARCHAR(50) NOT NULL,
  review_notes TEXT,
  amendments_required TEXT[],
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

---

## IMPLEMENTATION PHASES

### PHASE 1: Positioning Package (Week 1-2) ✅ COMPLETE

**Backend:**
- [x] Add positioning fields to projects table
- [x] Create RPC function: generate_positioning_package()
- [x] RLS policies for Faces/Council access
- [x] Storage structure for positioning files

**Frontend:**
- [x] PositioningPackageUpload.tsx (Faces)
- [x] PositioningPackageViewer.tsx (Council)
- [x] Approve/Reject workflow

**Files Created:**
- ✅ `src/components/faces/PositioningPackageUpload.tsx`
- ✅ `src/components/project/PositioningPackageViewer.tsx`
- ✅ `src/domain/entities/positioning.ts`
- ✅ `supabase/migrations/20241024_positioning_system.sql`

---

### PHASE 2: Architect Portal (Week 3-5) 🔄 IN PROGRESS

**Backend:**
- [x] Create architect_invitations table
- [x] Create architect_draft_reviews table
- [x] RPC: create_architect_invitation()
- [x] RPC: validate_architect_invitation()
- [x] RPC: submit_architect_draft()
- [x] RPC: review_architect_draft()
- [x] Magic link system (90-day expiry)
- [ ] Email notifications

**Frontend:**
- [ ] ArchitectInviteDialog.tsx (Council)
- [ ] ArchitectPortal.tsx (External route)
- [ ] Draft upload interface
- [ ] Review feedback view

**Files Created:**
- ✅ `src/domain/entities/architect.ts`
- ✅ `supabase/migrations/20241024_architect_invitations.sql`
- ⏳ `src/components/project/ArchitectInviteDialog.tsx`
- ⏳ `src/pages/external/ArchitectPortal.tsx`
- ⏳ `src/components/architect/DraftUploadForm.tsx`

---

### PHASE 3: Draft Review System (Week 5)

**Backend:**
- [ ] Create architect_draft_reviews table
- [ ] RPC: submit_draft_review()
- [ ] Approval workflow logic

**Frontend:**
- [ ] ArchitectDraftReview.tsx (Council)
- [ ] DraftReviewCard.tsx (component)
- [ ] Amendment tracking

**Files:**
- `src/pages/app/ArchitectDraftReview.tsx`
- `src/components/planning/DraftReviewCard.tsx`

---

### PHASE 4: PA Application Tracking (Week 6-7)

**Backend:**
- [ ] Create planning_applications table
- [ ] Status transition logic
- [ ] Consultation tracking

**Frontend:**
- [ ] PAApplicationForm.tsx
- [ ] PAStatusTracker.tsx
- [ ] PADecisionUpload.tsx

**Files:**
- `src/components/planning/PAApplicationForm.tsx`
- `src/pages/app/PlanningApplication.tsx`
- `supabase/migrations/20241024_planning_applications.sql`

---

### PHASE 5: Integration (Week 8-9)

- [ ] Workflow automation
- [ ] Email notifications
- [ ] Task creation
- [ ] Dashboard widgets
- [ ] Status transitions

---

### PHASE 6: Testing (Week 10)

- [ ] Unit tests
- [ ] Integration tests
- [ ] End-to-end workflow test
- [ ] Permission testing
- [ ] Documentation

---

## PROJECT STATUS ADDITIONS

```typescript
// Positioning
'POSITIONING_PACKAGE_SENT'
'COUNCIL_EVALUATING_POSITIONING'
'POSITIONING_APPROVED'

// Architect
'ARCHITECT_INVITED'
'ARCHITECT_DRAFT_SUBMITTED'
'PA_DRAFT_UNDER_REVIEW'
'PA_DRAFT_AMENDMENTS_REQUESTED'
'PA_DRAFT_APPROVED'

// PA Malta
'PA_SUBMITTED'
'PA_UNDER_REVIEW'
'PA_ADDITIONAL_INFO_REQUESTED'
'PA_APPROVED'
'PA_REFUSED'
'PA_DECISION_NOTICE_UPLOADED'
```

---

## DOCUMENT CATEGORIES

Add to DocumentCategory enum:
```typescript
'faces_positioning_drawings'
'faces_positioning_cad'
'architect_pa_application'
'architect_drawings'
'pa_decision_notice'
'pa_approved_plans'
```

---

## CRITICAL CHECKPOINTS

### Checkpoint 1 (Week 2)
- ✅ Positioning package upload working
- ✅ Council can view and approve
- ✅ Documents stored correctly

### Checkpoint 2 (Week 5)
- ✅ Architect magic link working
- ✅ Draft upload functional
- ✅ Review workflow complete

### Checkpoint 3 (Week 7)
- ✅ PA tracking operational
- ✅ Status updates working
- ✅ Decision upload functional

### Checkpoint 4 (Week 10)
- ✅ End-to-end workflow tested
- ✅ All permissions correct
- ✅ Documentation complete

---

## TESTING SCENARIOS

**Scenario 1: Happy Path**
1. Faces uploads positioning → Council approves
2. Council invites architect → Architect uploads draft
3. Council/Faces review → Approve for submission
4. Submit to PA → Track status → Upload decision

**Scenario 2: Amendment Flow**
1. Architect uploads draft
2. Council requests amendments
3. Architect revises and resubmits
4. Approved on revision 2

**Scenario 3: PA Additional Info**
1. PA submitted
2. PA requests additional info
3. Council/Architect respond
4. Application proceeds

---

## SUCCESS CRITERIA

- [ ] Complete workflow from survey to PA decision
- [ ] Architect portal functional (90-day links)
- [ ] Draft review by both Council and Faces
- [ ] PA tracking with manual status updates
- [ ] All documents stored and versioned
- [ ] Complete audit trail
- [ ] Email notifications working
- [ ] Permissions enforced

---

## DELIVERABLES

**Code:**
- 15+ new components
- 3 database migrations
- 8+ RPC functions
- Type definitions

**Documentation:**
- User guides (Council, Architect)
- Technical documentation
- API documentation
- Testing guides

**Database:**
- 3 new tables
- 20+ new fields
- RLS policies
- Indexes

---

## RISKS & MITIGATION

| Risk | Mitigation |
|------|------------|
| PA Malta API unavailable | Manual tracking with PA portal links |
| Complex review workflow | Mirror surveyor module pattern |
| Document versioning | Use existing document system |
| Permission complexity | Extend current RBAC system |

---

## DEPENDENCIES

**Must Complete First:**
- ✅ Surveyor module
- ✅ Document management system
- ✅ Permission system
- ✅ Email notification infrastructure

**Nice to Have:**
- 🟡 Faces submittal interface
- 🟡 Advanced dashboard
- 🟡 Reporting system

---

## NEXT STEPS

**Immediate (This Week):**
1. Create database migration for positioning
2. Implement PositioningPackageUpload component
3. Test positioning workflow

**Week 2:**
1. Start architect invitation system
2. Create magic link infrastructure
3. Build architect portal structure

**Week 3:**
Continue with architect draft upload...

---

**Document Version:** 1.0  
**Last Updated:** October 24, 2025  
**Owner:** Development Team  
**Status:** APPROVED FOR IMPLEMENTATION
