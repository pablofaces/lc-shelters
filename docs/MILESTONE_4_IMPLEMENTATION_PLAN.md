# 🚀 MILESTONE 4 - INSTALLATION & COMPLETION
**Implementation Plan**  
**Status:** 📋 Ready to Start  
**Estimated Time:** 6-8 hours

---

## 🎯 **OBJECTIVE**

Implement the complete installation workflow from PA approval through final completion, including contractor management, installation scheduling, progress tracking, and completion verification.

---

## 📊 **CURRENT STATUS**

**Milestone 4 Progress:** 40% → Target 100%

| Component | Current | Target | Gap |
|-----------|---------|--------|-----|
| Status Tracking | ✅ 100% | 100% | None |
| Installation Management | ❌ 0% | 100% | Critical |
| Progress Tracking | ❌ 0% | 100% | High |
| Completion Checklist | ❌ 0% | 100% | High |
| Documentation | ❌ 0% | 100% | Medium |

---

## 🔄 **WORKFLOW OVERVIEW**

### **The Installation Process:**

```
PA_APPROVED / PA_APPROVED_WITH_CONDITIONS
  ↓ (Faces schedules installation)
INSTALL_SCHEDULED
  ↓ (Contractor assigned, date set)
INSTALL_IN_PROGRESS
  ↓ (Civil works, shelter delivery, installation)
INSTALLED
  ↓ (Final inspection, documentation)
COMPLETE
  ↓ (Optional: Maintenance tracking)
POST_INSTALLATION
```

---

## 📋 **IMPLEMENTATION PHASES**

### **Phase 1: Database Schema (1 hour)**

#### **Tables to Create:**

**1. installation_schedules**
```sql
CREATE TABLE installation_schedules (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  
  -- Contractor details
  contractor_name TEXT NOT NULL,
  contractor_contact TEXT,
  contractor_email TEXT,
  
  -- Scheduling
  scheduled_date DATE NOT NULL,
  estimated_duration_days INTEGER,
  actual_start_date DATE,
  actual_completion_date DATE,
  
  -- Status
  status TEXT NOT NULL, -- scheduled, in_progress, completed, delayed, cancelled
  
  -- Notes
  notes TEXT,
  delay_reason TEXT,
  
  -- Audit
  created_by UUID REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

**2. installation_milestones**
```sql
CREATE TABLE installation_milestones (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  installation_schedule_id UUID NOT NULL REFERENCES installation_schedules(id) ON DELETE CASCADE,
  
  -- Milestone details
  milestone_type TEXT NOT NULL, -- civil_works, shelter_delivery, installation, inspection
  milestone_name TEXT NOT NULL,
  description TEXT,
  
  -- Status
  status TEXT NOT NULL, -- pending, in_progress, completed, blocked
  completed_date DATE,
  
  -- Progress
  progress_percentage INTEGER DEFAULT 0,
  
  -- Notes
  notes TEXT,
  blocker_reason TEXT,
  
  -- Audit
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

**3. installation_documents**
```sql
CREATE TABLE installation_documents (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  installation_schedule_id UUID NOT NULL REFERENCES installation_schedules(id) ON DELETE CASCADE,
  document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  
  -- Document type
  document_type TEXT NOT NULL, -- progress_photo, completion_certificate, inspection_report, warranty
  
  -- Metadata
  uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  uploaded_by UUID REFERENCES users(id)
);
```

**4. completion_checklists**
```sql
CREATE TABLE completion_checklists (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  
  -- Checklist items
  shelter_installed BOOLEAN DEFAULT FALSE,
  shelter_level_and_secure BOOLEAN DEFAULT FALSE,
  electrical_connected BOOLEAN DEFAULT FALSE,
  lighting_functional BOOLEAN DEFAULT FALSE,
  signage_installed BOOLEAN DEFAULT FALSE,
  area_cleaned BOOLEAN DEFAULT FALSE,
  safety_compliant BOOLEAN DEFAULT FALSE,
  
  -- Inspection
  inspected_by UUID REFERENCES users(id),
  inspected_at TIMESTAMP WITH TIME ZONE,
  inspection_notes TEXT,
  
  -- Approval
  approved_by UUID REFERENCES users(id),
  approved_at TIMESTAMP WITH TIME ZONE,
  
  -- Audit
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

**5. maintenance_records** (Optional - Future)
```sql
CREATE TABLE maintenance_records (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  
  -- Maintenance details
  maintenance_type TEXT NOT NULL, -- routine, repair, emergency
  description TEXT NOT NULL,
  scheduled_date DATE,
  completed_date DATE,
  
  -- Status
  status TEXT NOT NULL, -- scheduled, in_progress, completed, cancelled
  
  -- Cost
  estimated_cost DECIMAL(10,2),
  actual_cost DECIMAL(10,2),
  
  -- Contractor
  contractor_name TEXT,
  
  -- Audit
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

#### **RPC Functions:**

```sql
-- Schedule installation
CREATE OR REPLACE FUNCTION schedule_installation(
  p_project_id UUID,
  p_contractor_name TEXT,
  p_contractor_contact TEXT,
  p_contractor_email TEXT,
  p_scheduled_date DATE,
  p_estimated_duration_days INTEGER,
  p_notes TEXT
)
RETURNS JSON;

-- Update installation progress
CREATE OR REPLACE FUNCTION update_installation_progress(
  p_installation_id UUID,
  p_status TEXT,
  p_actual_start_date DATE,
  p_notes TEXT
)
RETURNS JSON;

-- Complete milestone
CREATE OR REPLACE FUNCTION complete_installation_milestone(
  p_milestone_id UUID,
  p_notes TEXT
)
RETURNS JSON;

-- Submit completion checklist
CREATE OR REPLACE FUNCTION submit_completion_checklist(
  p_project_id UUID,
  p_checklist_data JSON,
  p_inspection_notes TEXT
)
RETURNS JSON;
```

---

### **Phase 2: TypeScript Types (30 minutes)**

**File:** `src/domain/entities/milestone4.ts`

```typescript
// Installation Schedule
export interface InstallationSchedule {
  id: string
  project_id: string
  contractor_name: string
  contractor_contact?: string
  contractor_email?: string
  scheduled_date: string
  estimated_duration_days?: number
  actual_start_date?: string
  actual_completion_date?: string
  status: InstallationStatus
  notes?: string
  delay_reason?: string
  created_by?: string
  created_at: string
  updated_at: string
}

export type InstallationStatus = 
  | 'scheduled'
  | 'in_progress'
  | 'completed'
  | 'delayed'
  | 'cancelled'

// Installation Milestone
export interface InstallationMilestone {
  id: string
  installation_schedule_id: string
  milestone_type: MilestoneType
  milestone_name: string
  description?: string
  status: MilestoneStatus
  completed_date?: string
  progress_percentage: number
  notes?: string
  blocker_reason?: string
  created_at: string
  updated_at: string
}

export type MilestoneType = 
  | 'civil_works'
  | 'shelter_delivery'
  | 'installation'
  | 'inspection'

export type MilestoneStatus = 
  | 'pending'
  | 'in_progress'
  | 'completed'
  | 'blocked'

// Completion Checklist
export interface CompletionChecklist {
  id: string
  project_id: string
  shelter_installed: boolean
  shelter_level_and_secure: boolean
  electrical_connected: boolean
  lighting_functional: boolean
  signage_installed: boolean
  area_cleaned: boolean
  safety_compliant: boolean
  inspected_by?: string
  inspected_at?: string
  inspection_notes?: string
  approved_by?: string
  approved_at?: string
  created_at: string
  updated_at: string
}

// Form Data Types
export interface InstallationScheduleFormData {
  contractor_name: string
  contractor_contact?: string
  contractor_email?: string
  scheduled_date: string
  estimated_duration_days?: number
  notes?: string
}

export interface CompletionChecklistFormData {
  shelter_installed: boolean
  shelter_level_and_secure: boolean
  electrical_connected: boolean
  lighting_functional: boolean
  signage_installed: boolean
  area_cleaned: boolean
  safety_compliant: boolean
  inspection_notes?: string
}
```

---

### **Phase 3: UI Components (4 hours)**

#### **Component 1: InstallationScheduleDialog.tsx** (1 hour)

**Purpose:** Faces schedules installation with contractor details

**Features:**
- Contractor name, contact, email
- Scheduled date picker
- Estimated duration
- Notes field
- Validation
- Submit to database

**Usage:**
```typescript
<InstallationScheduleDialog
  open={scheduleDialogOpen}
  onOpenChange={setScheduleDialogOpen}
  projectId={project.id}
  onScheduled={() => {
    refetch()
    toast({ title: "Installation Scheduled" })
  }}
/>
```

---

#### **Component 2: InstallationProgressCard.tsx** (1.5 hours)

**Purpose:** Track installation progress with milestones

**Features:**
- Overall progress bar
- Milestone list with status indicators
- Mark milestones as complete
- Add progress photos
- Update status (in_progress, delayed, completed)
- Delay reason entry
- Timeline visualization

**Milestones:**
1. Civil Works (foundation, electrical conduit)
2. Shelter Delivery (shelter arrives on site)
3. Installation (shelter erected and secured)
4. Final Inspection (quality check)

**Usage:**
```typescript
<InstallationProgressCard
  projectId={project.id}
  installationSchedule={schedule}
  onProgressUpdate={() => refetch()}
/>
```

---

#### **Component 3: CompletionChecklistDialog.tsx** (1 hour)

**Purpose:** Final inspection checklist before marking complete

**Features:**
- Checklist items with checkboxes
- Inspection notes textarea
- Inspector name (auto-filled from user)
- Inspection date (auto-filled)
- Photo upload for completion evidence
- Submit button (marks project as COMPLETE)

**Checklist Items:**
- ✓ Shelter installed and secured
- ✓ Shelter level and properly aligned
- ✓ Electrical connection completed
- ✓ Lighting functional
- ✓ Signage installed
- ✓ Area cleaned and debris removed
- ✓ Safety requirements met

**Usage:**
```typescript
<CompletionChecklistDialog
  open={checklistDialogOpen}
  onOpenChange={setChecklistDialogOpen}
  projectId={project.id}
  onComplete={() => {
    refetch()
    toast({ title: "Project Completed!" })
  }}
/>
```

---

#### **Component 4: InstallationTimelineView.tsx** (30 minutes)

**Purpose:** Visual timeline of installation progress

**Features:**
- Timeline visualization
- Milestone markers
- Status indicators
- Date labels
- Progress photos inline
- Expandable details

---

### **Phase 4: Integration (1 hour)**

#### **ProjectDetail.tsx Updates:**

**1. Add Installation Section (after PA approval):**
```typescript
{(project.status === 'PA_APPROVED' || 
  project.status === 'PA_APPROVED_WITH_CONDITIONS') && (
  <Card>
    <CardHeader>
      <CardTitle>Installation</CardTitle>
    </CardHeader>
    <CardContent>
      {!installationSchedule ? (
        <Button onClick={() => setScheduleDialogOpen(true)}>
          <Calendar /> Schedule Installation
        </Button>
      ) : (
        <InstallationProgressCard
          projectId={project.id}
          installationSchedule={installationSchedule}
          onProgressUpdate={() => refetch()}
        />
      )}
    </CardContent>
  </Card>
)}
```

**2. Add Completion Button (when installed):**
```typescript
{project.status === 'INSTALLED' && (
  <Button onClick={() => setChecklistDialogOpen(true)}>
    <CheckCircle /> Complete Project
  </Button>
)}
```

---

### **Phase 5: Testing (1 hour)**

#### **Test Scenarios:**

1. **Schedule Installation**
   - [ ] Schedule with all details
   - [ ] Schedule with minimal details
   - [ ] Validate required fields
   - [ ] Check database entry

2. **Track Progress**
   - [ ] Mark milestone as in progress
   - [ ] Complete milestone
   - [ ] Upload progress photo
   - [ ] Update overall status

3. **Complete Project**
   - [ ] Fill completion checklist
   - [ ] Upload completion photos
   - [ ] Submit checklist
   - [ ] Verify status change to COMPLETE

4. **Edge Cases**
   - [ ] Delay installation
   - [ ] Cancel installation
   - [ ] Reschedule installation
   - [ ] Block milestone

---

## 📊 **IMPLEMENTATION TIMELINE**

| Phase | Task | Time | Status |
|-------|------|------|--------|
| 1 | Database Schema | 1h | ⏳ Pending |
| 1 | RPC Functions | 30min | ⏳ Pending |
| 2 | TypeScript Types | 30min | ⏳ Pending |
| 3 | InstallationScheduleDialog | 1h | ⏳ Pending |
| 3 | InstallationProgressCard | 1.5h | ⏳ Pending |
| 3 | CompletionChecklistDialog | 1h | ⏳ Pending |
| 3 | InstallationTimelineView | 30min | ⏳ Pending |
| 4 | ProjectDetail Integration | 1h | ⏳ Pending |
| 5 | Testing | 1h | ⏳ Pending |
| **TOTAL** | **All Tasks** | **8h** | **0%** |

---

## 🎯 **SUCCESS CRITERIA**

### **Milestone 4 is complete when:**
- [x] Database tables created
- [x] RPC functions deployed
- [x] TypeScript types defined
- [x] All UI components built
- [x] ProjectDetail integration complete
- [x] Installation can be scheduled
- [x] Progress can be tracked
- [x] Milestones can be completed
- [x] Completion checklist works
- [x] Project status updates correctly
- [x] All workflows tested

---

## 🚀 **QUICK START**

### **To implement Milestone 4:**

1. **Run database migrations** (Phase 1)
2. **Create TypeScript types** (Phase 2)
3. **Build UI components** (Phase 3)
4. **Integrate into ProjectDetail** (Phase 4)
5. **Test end-to-end** (Phase 5)

### **Estimated completion:** 1 full working day (8 hours)

---

## 📚 **DOCUMENTATION TO CREATE**

1. **MILESTONE_4_IMPLEMENTATION_GUIDE.md** - Detailed implementation steps
2. **MILESTONE_4_COMPLETE.md** - Completion summary
3. **MILESTONE_4_QUICK_REFERENCE.md** - Developer quick reference

---

**Status:** 📋 Ready to Start  
**Complexity:** Medium  
**Dependencies:** Milestone 3 Complete ✅  
**Blockers:** None  
**Risk:** Low  

**Ready to begin Milestone 4 implementation!** 🚀
