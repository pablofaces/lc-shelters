# Tenant Dashboard - Comprehensive Analysis & Recommendations

## 📊 Current State Analysis

### Existing Pages (Tenant Perspective)
1. **Dashboard** (`/app/dashboard`) - Basic stats, recent projects
2. **Applications** (`/app/projects`) - Project list view
3. **Tasks** (`/app/tasks`) - Task management with filters
4. **Documents** (`/app/documents`) - Document browser
5. **Analytics** (`/app/analytics`) - Analytics/reporting
6. **Help** (`/app/help`) - Help center
7. **User Profile** (`/app/profile`) - User settings

### Current Dashboard Features
✅ **Stats Cards:**
- Total Applications
- Active Applications  
- Completed Applications

✅ **Quick Actions:**
- Create New Application
- View All Applications
- Browse Documents

✅ **Recent Applications:**
- Last 5 projects
- Basic info (bus stop, status, date)
- Click to view details

### Current Limitations
❌ No workflow stage visualization
❌ No pending actions/alerts
❌ No task overview on dashboard
❌ No status-based filtering
❌ No timeline/calendar view
❌ No notifications center
❌ No quick stats by status
❌ No performance metrics
❌ Limited actionable insights

---

## 🎯 Tenant User Personas & Needs

### 1. **Executive Secretary** (Primary Admin)
**Daily Tasks:**
- Monitor all applications across workflow stages
- Assign tasks to staff
- Track pending mayor approvals
- Manage surveyor invitations
- Upload documents
- Coordinate with Faces NGO

**Dashboard Needs:**
- Overview of ALL workflow stages
- Pending mayor approvals (urgent)
- Tasks assigned to team
- Recent activity feed
- Quick access to create new application

### 2. **Mayor** (Decision Maker)
**Daily Tasks:**
- Review applications requiring authorization
- Approve/reject applications
- Monitor council's application portfolio

**Dashboard Needs:**
- Applications awaiting my approval
- Recently approved/rejected
- Overall council performance
- Minimal clutter, focused on decisions

### 3. **Staff** (Operational)
**Daily Tasks:**
- Work on assigned tasks
- Upload documents
- Update project status
- Communicate with surveyors/architects

**Dashboard Needs:**
- My assigned tasks
- Projects I'm working on
- Upcoming deadlines
- Document upload shortcuts

---

## 🏗️ Recommended Dashboard Architecture

### **Main Dashboard** (`/app/dashboard`)
**Purpose:** High-level overview + quick actions

**Layout Sections:**

#### 1. **Hero Stats Bar** (Top)
```
┌─────────────────────────────────────────────────────────────┐
│  📊 Active: 12    ⏰ Pending Approval: 3    ✅ Completed: 45 │
│  🚨 Overdue Tasks: 2    📅 Due Today: 5                      │
└─────────────────────────────────────────────────────────────┘
```

#### 2. **Workflow Pipeline** (Visual Funnel)
```
┌──────────────────────────────────────────────────────────────┐
│  WORKFLOW STAGES                                              │
│  ┌──────┐  ┌──────┐  ┌──────┐  ┌──────┐  ┌──────┐  ┌──────┐│
│  │Draft │→ │Mayor │→ │Survey│→ │Faces │→ │PA    │→ │Install││
│  │  3   │  │  2   │  │  4   │  │  5   │  │  8   │  │  1   ││
│  └──────┘  └──────┘  └──────┘  └──────┘  └──────┘  └──────┘│
│  Click any stage to see projects in that phase               │
└──────────────────────────────────────────────────────────────┘
```

#### 3. **Urgent Actions Panel** (Left Column)
```
┌────────────────────────────────┐
│ 🔴 REQUIRES IMMEDIATE ACTION   │
├────────────────────────────────┤
│ • Mayor Approval Needed (3)    │
│ • Overdue Tasks (2)            │
│ • Expiring Surveys (1)         │
│ • Documents Missing (4)        │
└────────────────────────────────┘
```

#### 4. **My Tasks Widget** (Center)
```
┌────────────────────────────────┐
│ ✅ MY TASKS (8)                │
├────────────────────────────────┤
│ 🔴 Upload PA Decision (Due Now)│
│ 🟡 Review Survey (Due Tomorrow)│
│ 🟢 Invite Surveyor (Due Fri)  │
│ [View All Tasks →]             │
└────────────────────────────────┘
```

#### 5. **Recent Activity Feed** (Right Column)
```
┌────────────────────────────────┐
│ 📰 RECENT ACTIVITY             │
├────────────────────────────────┤
│ • Survey completed - Tower Rd  │
│ • Mayor approved - Main St     │
│ • Document uploaded - Bay St   │
│ [View All Activity →]          │
└────────────────────────────────┘
```

#### 6. **Quick Actions Bar** (Bottom)
```
┌──────────────────────────────────────────────────────────────┐
│  [+ New Application]  [📤 Upload Docs]  [👤 Invite Surveyor] │
└──────────────────────────────────────────────────────────────┘
```

---

## 📂 Sub-Dashboards (Drill-Down Views)

### **1. Workflow Stage Dashboard** (`/app/workflow/:stage`)
**Purpose:** Deep dive into specific workflow phase

**Example: Survey Stage Dashboard**
```
┌──────────────────────────────────────────────────────────────┐
│  📍 SURVEY STAGE (4 Projects)                                │
├──────────────────────────────────────────────────────────────┤
│  Status Breakdown:                                            │
│  • Awaiting Survey: 2                                        │
│  • Survey In Progress: 1                                     │
│  • Survey Completed: 1                                       │
│                                                               │
│  ┌─────────────────────────────────────────────────────────┐│
│  │ Tower Road - SLM-001                                     ││
│  │ Status: Survey Requested                                 ││
│  │ Surveyor: john@survey.com                                ││
│  │ Days Remaining: 23/30                                    ││
│  │ [View] [Resend Invite] [Cancel]                          ││
│  └─────────────────────────────────────────────────────────┘│
└──────────────────────────────────────────────────────────────┘
```

### **2. Mayor Approval Dashboard** (`/app/mayor-approvals`)
**Purpose:** Dedicated view for mayor authorization workflow

**Features:**
- List of pending approvals
- One-click approve/reject
- Batch approval capability
- Historical decisions
- Authorization notes

### **3. Tasks Dashboard** (Already exists at `/app/tasks`)
**Enhancements Needed:**
- Add calendar view
- Add kanban board view
- Add task templates
- Add bulk actions
- Add task dependencies

### **4. Documents Dashboard** (Already exists at `/app/documents`)
**Enhancements Needed:**
- Add document status tracking
- Add version comparison
- Add bulk download
- Add document templates
- Add expiry tracking

### **5. Analytics Dashboard** (Already exists at `/app/analytics`)
**Enhancements Needed:**
- Add workflow stage metrics
- Add time-in-stage analysis
- Add bottleneck identification
- Add forecasting
- Add export capabilities

---

## 🎨 UI/UX Design Principles

### **1. Progressive Disclosure**
- Show summary on main dashboard
- Drill down for details
- Breadcrumb navigation
- Clear back buttons

### **2. Action-Oriented Design**
- Every widget has clear CTA
- Reduce clicks to common actions
- Contextual quick actions
- Keyboard shortcuts

### **3. Visual Hierarchy**
```
Priority Levels:
🔴 Critical/Urgent (Red)
🟡 Important (Yellow/Orange)
🟢 Normal (Green)
⚪ Completed (Gray)
```

### **4. Responsive Layout**
- Desktop: Multi-column layout
- Tablet: 2-column layout
- Mobile: Single column, collapsible sections

### **5. Real-Time Updates**
- Live status changes
- Toast notifications
- Badge counters
- Refresh indicators

---

## 📋 Workflow Stages Breakdown

Based on `ProjectStatus` enum, here are the logical groupings:

### **Stage 1: Initiation** (2 statuses)
- `DRAFT` - Being created
- `PENDING_MAYOR_APPROVAL` - Awaiting authorization

### **Stage 2: Eligibility** (2 statuses)
- `ELIGIBILITY_REVIEW_REQUESTED` - Sent to Faces
- `ELIGIBILITY_REVIEW_SUBMITTED` - Faces reviewing

### **Stage 3: Survey** (3 statuses)
- `SURVEY_REQUESTED` - Surveyor invited
- `SURVEY_COMPLETED` - Survey submitted
- `SURVEY_RECEIVED` - Council received

### **Stage 4: Positioning** (5 statuses)
- `POSITIONING_COMPLETED` - Faces positioned
- `POSITIONING_PACKAGE_SENT` - Sent to council
- `COUNCIL_EVALUATING_POSITIONING` - Council reviewing
- `POSITIONING_APPROVED` - Council approved
- `POSITIONING_REJECTED` - Council rejected

### **Stage 5: Planning Application** (15 statuses)
- `ARCHITECT_INVITED` - Architect invited
- `ARCHITECT_DRAFT_SUBMITTED` - Draft received
- `PA_DRAFT_UNDER_REVIEW` - Reviewing draft
- `PA_DRAFT_AMENDMENTS_REQUESTED` - Changes needed
- `PA_DRAFT_APPROVED` - Draft approved
- `ARCHITECT_ENGAGED` - Architect working
- `PLANNING_APPLICATION_SUBMITTED` - PA submitted
- `PA_SUBMITTED` - At PA Malta
- `PA_UNDER_REVIEW` - PA reviewing
- `PA_ADDITIONAL_INFO_REQUESTED` - PA needs info
- `PA_AMENDMENTS_REQUESTED` - PA needs changes
- `PA_PENDING_DECISION` - Awaiting decision
- `PA_APPROVED` - PA approved
- `PA_APPROVED_WITH_CONDITIONS` - PA conditional
- `PA_REFUSED` - PA rejected

### **Stage 6: Approvals** (4 statuses)
- `AWAITING_FACES_APPROVAL` - Faces final review
- `FACES_APPROVED` - Faces approved
- `FACES_REJECTED` - Faces rejected
- `DECISION_NOTICE_UPLOADED` - Decision documented

### **Stage 7: DNO** (3 statuses)
- `DNO_SUBMITTED` - DNO application sent
- `DNO_APPROVED` - DNO approved
- `DNO_REJECTED` - DNO rejected

### **Stage 8: Installation** (7 statuses)
- `CIVIL_WORKS_IN_PROGRESS` - Site prep
- `CIVIL_WORKS_DONE` - Site ready
- `CERTIFIED` - Certified for install
- `INSTALL_SCHEDULED` - Date set
- `INSTALL_IN_PROGRESS` - Installing
- `INSTALLED` - Installed
- `COMPLETE` - Fully complete

---

## 🎯 Recommended Implementation Phases

### **Phase 1: Enhanced Main Dashboard** (Week 1)
**Priority: HIGH**
- Add workflow pipeline visualization
- Add urgent actions panel
- Add my tasks widget
- Add recent activity feed
- Improve stats cards with status breakdown

**Components to Create:**
- `WorkflowPipeline.tsx` - Visual funnel
- `UrgentActionsPanel.tsx` - Alert widget
- `MyTasksWidget.tsx` - Task summary
- `ActivityFeed.tsx` - Recent activity
- `EnhancedStatsCards.tsx` - Better metrics

### **Phase 2: Workflow Stage Dashboards** (Week 2)
**Priority: HIGH**
- Create stage-specific views
- Add stage filtering
- Add stage-specific actions
- Add progress tracking

**Components to Create:**
- `WorkflowStageDashboard.tsx` - Base component
- `SurveyStageView.tsx` - Survey-specific
- `PAStageView.tsx` - PA-specific
- `InstallStageView.tsx` - Installation-specific

### **Phase 3: Mayor Approval Dashboard** (Week 3)
**Priority: MEDIUM**
- Dedicated approval interface
- Batch approval capability
- Authorization history
- Decision templates

**Components to Create:**
- `MayorApprovalDashboard.tsx` - Main view
- `ApprovalCard.tsx` - Individual approval
- `BatchApprovalDialog.tsx` - Bulk actions
- `ApprovalHistory.tsx` - Past decisions

### **Phase 4: Enhanced Sub-Dashboards** (Week 4)
**Priority: MEDIUM**
- Improve Tasks dashboard (calendar, kanban)
- Improve Documents dashboard (tracking, versions)
- Improve Analytics dashboard (forecasting)

**Components to Create:**
- `TaskCalendar.tsx` - Calendar view
- `TaskKanban.tsx` - Kanban board
- `DocumentTracker.tsx` - Status tracking
- `AnalyticsForecast.tsx` - Predictions

### **Phase 5: Mobile Optimization** (Week 5)
**Priority: LOW**
- Responsive layouts
- Mobile-specific navigation
- Touch-optimized interactions
- Progressive web app features

---

## 🎨 Visual Design Mockup

### Color Scheme
```
Primary: #000000 (Black) - Headers, primary actions
Secondary: #6B7280 (Gray) - Secondary text
Success: #10B981 (Green) - Completed, approved
Warning: #F59E0B (Orange) - Pending, in progress
Danger: #EF4444 (Red) - Urgent, overdue, rejected
Info: #3B82F6 (Blue) - Information, links
```

### Typography
```
Headings: Inter Bold
Body: Inter Regular
Monospace: JetBrains Mono (for IDs, codes)
```

### Spacing
```
Container: max-w-7xl
Grid Gap: gap-6
Card Padding: p-6
Section Spacing: space-y-6
```

---

## 📊 Data Requirements

### API Endpoints Needed
1. `GET /api/dashboard/stats` - Overall statistics
2. `GET /api/dashboard/workflow-pipeline` - Stage counts
3. `GET /api/dashboard/urgent-actions` - Alerts
4. `GET /api/dashboard/my-tasks` - User tasks
5. `GET /api/dashboard/activity-feed` - Recent activity
6. `GET /api/workflow/:stage/projects` - Stage-specific projects
7. `GET /api/mayor/pending-approvals` - Mayor queue

### Real-Time Updates
- WebSocket connection for live updates
- Polling interval: 30 seconds (fallback)
- Optimistic UI updates
- Background sync

---

## 🚀 Success Metrics

### User Engagement
- Time to complete common actions
- Dashboard visit frequency
- Feature adoption rate
- User satisfaction score

### Operational Efficiency
- Reduced time-in-stage
- Faster approval times
- Fewer missed deadlines
- Better task completion rate

### System Performance
- Page load time < 2s
- Real-time update latency < 500ms
- 99.9% uptime
- Zero data loss

---

## 🎯 Next Steps

### Before Development
1. **Review this document** with stakeholders
2. **Prioritize features** based on user feedback
3. **Create wireframes** for key screens
4. **Define API contracts** with backend team
5. **Set up analytics** tracking

### Development Approach
1. **Start with Phase 1** (Enhanced Main Dashboard)
2. **Build reusable components** (cards, widgets, charts)
3. **Implement real-time updates** early
4. **Test with real users** after each phase
5. **Iterate based on feedback**

### Design System
- Use existing shadcn/ui components
- Create custom dashboard components
- Document component usage
- Build Storybook for components

---

## 📝 Questions to Answer

1. **Which workflow stages are most critical** for tenants to monitor?
2. **What actions do users perform most frequently?**
3. **How many projects does a typical council manage** at once?
4. **What are the biggest pain points** in current workflow?
5. **Do different roles need different dashboards?**
6. **Should we have a mobile app** or just responsive web?
7. **What notifications are most important?**
8. **How much historical data** should be visible?

---

**Status:** 📋 ANALYSIS COMPLETE - AWAITING STAKEHOLDER REVIEW
**Next:** Design wireframes for Phase 1 components
