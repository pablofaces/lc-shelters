# Tenant Dashboard - Visual Layout Plan

## 🎨 Main Dashboard Layout (Desktop View)

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ HEADER: Logo | Council Name | Search | Notifications | Profile              │
└─────────────────────────────────────────────────────────────────────────────┘
┌──────┬──────────────────────────────────────────────────────────────────────┐
│      │                                                                       │
│      │  ┌─────────────────────────────────────────────────────────────────┐│
│      │  │ 📊 QUICK STATS                                                   ││
│      │  │ ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐   ││
│      │  │ │Active:12│ │Pending:3│ │Complete │ │Overdue:2│ │Due:5    │   ││
│      │  │ └─────────┘ └─────────┘ └─────────┘ └─────────┘ └─────────┘   ││
│      │  └─────────────────────────────────────────────────────────────────┘│
│      │                                                                       │
│ SIDE │  ┌─────────────────────────────────────────────────────────────────┐│
│ BAR  │  │ 🔄 WORKFLOW PIPELINE                                             ││
│      │  │ ┌────┐   ┌────┐   ┌────┐   ┌────┐   ┌────┐   ┌────┐   ┌────┐ ││
│ Home │  │ │ 📝 │ → │ 👔 │ → │ 📍 │ → │ 🏢 │ → │ 📋 │ → │ 🔨 │ → │ ✅ │ ││
│Apps  │  │ │ 3  │   │ 2  │   │ 4  │   │ 5  │   │ 8  │   │ 3  │   │ 1  │ ││
│Tasks │  │ │Draft   │Mayor  │Survey │Faces  │PA     │Install│Done │ ││
│Docs  │  │ └────┘   └────┘   └────┘   └────┘   └────┘   └────┘   └────┘ ││
│Help  │  │ Click any stage to filter projects                               ││
│      │  └─────────────────────────────────────────────────────────────────┘│
│Users │                                                                       │
│      │  ┌──────────────────┬──────────────────────┬──────────────────────┐│
│      │  │ 🔴 URGENT        │ ✅ MY TASKS (8)      │ 📰 ACTIVITY FEED     ││
│      │  │                  │                      │                       ││
│      │  │ • Mayor Approval │ 🔴 Upload PA         │ • Survey completed   ││
│      │  │   Needed (3)     │    Decision          │   Tower Road         ││
│      │  │   [View All →]   │    Due: Today        │                      ││
│      │  │                  │                      │ • Mayor approved     ││
│      │  │ • Overdue Tasks  │ 🟡 Review Survey     │   Main Street        ││
│      │  │   (2)            │    Due: Tomorrow     │                      ││
│      │  │   [View All →]   │                      │ • Document uploaded  ││
│      │  │                  │ 🟢 Invite Surveyor   │   Bay Street         ││
│      │  │ • Expiring       │    Due: Friday       │                      ││
│      │  │   Surveys (1)    │                      │ • Task completed     ││
│      │  │   [View All →]   │ [View All Tasks →]   │   Republic Street    ││
│      │  │                  │                      │                       ││
│      │  │ • Missing Docs   │                      │ [View All →]         ││
│      │  │   (4)            │                      │                       ││
│      │  │   [View All →]   │                      │                       ││
│      │  └──────────────────┴──────────────────────┴──────────────────────┘│
│      │                                                                       │
│      │  ┌─────────────────────────────────────────────────────────────────┐│
│      │  │ 📂 RECENT APPLICATIONS                                           ││
│      │  │ ┌─────────────────────────────────────────────────────────────┐ ││
│      │  │ │ Tower Road - SLM-001                    Survey Requested    │ ││
│      │  │ │ Surveyor: john@survey.com | 23 days left                    │ ││
│      │  │ │ [View] [Resend] [Cancel]                                    │ ││
│      │  │ └─────────────────────────────────────────────────────────────┘ ││
│      │  │ ┌─────────────────────────────────────────────────────────────┐ ││
│      │  │ │ Main Street - VLT-042                   Pending Mayor       │ ││
│      │  │ │ Submitted: 2 days ago | Awaiting authorization              │ ││
│      │  │ │ [View] [Authorize] [Reject]                                 │ ││
│      │  │ └─────────────────────────────────────────────────────────────┘ ││
│      │  │ [View All Applications →]                                        ││
│      │  └─────────────────────────────────────────────────────────────────┘│
│      │                                                                       │
│      │  ┌─────────────────────────────────────────────────────────────────┐│
│      │  │ ⚡ QUICK ACTIONS                                                 ││
│      │  │ [+ New Application] [📤 Upload Docs] [👤 Invite Surveyor]       ││
│      │  └─────────────────────────────────────────────────────────────────┘│
│      │                                                                       │
└──────┴───────────────────────────────────────────────────────────────────────┘
```

---

## 📱 Mobile View Layout

```
┌─────────────────────────┐
│ ☰  Council Name    🔔 👤│
├─────────────────────────┤
│                         │
│ 📊 STATS                │
│ ┌─────┐ ┌─────┐        │
│ │12   │ │3    │        │
│ │Active│ │Pend │        │
│ └─────┘ └─────┘        │
│ [View All Stats →]      │
│                         │
├─────────────────────────┤
│ 🔴 URGENT (5)           │
│ • Mayor Approval (3)    │
│ • Overdue Tasks (2)     │
│ [View All →]            │
├─────────────────────────┤
│ ✅ MY TASKS (8)         │
│ 🔴 Upload PA Decision   │
│    Due: Today           │
│ [View All →]            │
├─────────────────────────┤
│ 📂 RECENT APPS          │
│ Tower Road - SLM-001    │
│ Survey Requested        │
│ [View]                  │
├─────────────────────────┤
│ ⚡ QUICK ACTIONS         │
│ [+ New] [📤] [👤]       │
└─────────────────────────┘
```

---

## 🎯 Workflow Stage Dashboard Example

### Survey Stage View (`/app/workflow/survey`)

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ ← Back to Dashboard                                                          │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  📍 SURVEY STAGE                                                             │
│  4 Projects in this stage                                                    │
│                                                                              │
│  ┌──────────────────────────────────────────────────────────────────────┐  │
│  │ STATUS BREAKDOWN                                                      │  │
│  │ ┌─────────────────┐ ┌─────────────────┐ ┌─────────────────┐        │  │
│  │ │ Awaiting Survey │ │ In Progress     │ │ Completed       │        │  │
│  │ │       2         │ │       1         │ │       1         │        │  │
│  │ └─────────────────┘ └─────────────────┘ └─────────────────┘        │  │
│  └──────────────────────────────────────────────────────────────────────┘  │
│                                                                              │
│  ┌──────────────────────────────────────────────────────────────────────┐  │
│  │ 📍 Tower Road - SLM-001                                               │  │
│  │ ┌────────────────────────────────────────────────────────────────┐   │  │
│  │ │ Status: Survey Requested                                        │   │  │
│  │ │ Surveyor: john@survey.com                                       │   │  │
│  │ │ Invited: 7 days ago                                             │   │  │
│  │ │                                                                  │   │  │
│  │ │ ⏱️ Days Remaining: 23/30                                         │   │  │
│  │ │ [████████████████░░░░░░░░] 77%                                  │   │  │
│  │ │                                                                  │   │  │
│  │ │ [View Project] [Resend Invite] [Cancel Survey] [Contact]        │   │  │
│  │ └────────────────────────────────────────────────────────────────┘   │  │
│  └──────────────────────────────────────────────────────────────────────┘  │
│                                                                              │
│  ┌──────────────────────────────────────────────────────────────────────┐  │
│  │ 📍 Main Street - VLT-042                                              │  │
│  │ ┌────────────────────────────────────────────────────────────────┐   │  │
│  │ │ Status: Survey In Progress                                      │   │  │
│  │ │ Surveyor: maria@geosurvey.com                                   │   │  │
│  │ │ Started: 2 days ago                                             │   │  │
│  │ │                                                                  │   │  │
│  │ │ ⏱️ Days Remaining: 28/30                                         │   │  │
│  │ │ [████████████████████████░░] 93%                                │   │  │
│  │ │                                                                  │   │  │
│  │ │ 📧 Last Activity: Surveyor accessed link (1 day ago)            │   │  │
│  │ │                                                                  │   │  │
│  │ │ [View Project] [Contact Surveyor] [Request Update]              │   │  │
│  │ └────────────────────────────────────────────────────────────────┘   │  │
│  └──────────────────────────────────────────────────────────────────────┘  │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 👔 Mayor Approval Dashboard

### Dedicated View (`/app/mayor-approvals`)

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ 👔 MAYOR APPROVALS                                                           │
│ 3 Applications Awaiting Your Authorization                                   │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  ┌──────────────────────────────────────────────────────────────────────┐  │
│  │ 📍 Tower Road - SLM-001                                               │  │
│  │ ┌────────────────────────────────────────────────────────────────┐   │  │
│  │ │ Submitted: 2 days ago by John Smith (Executive Secretary)      │   │  │
│  │ │                                                                  │   │  │
│  │ │ 📷 Site Photo:                                                   │   │  │
│  │ │ [Photo thumbnail]                                                │   │  │
│  │ │                                                                  │   │  │
│  │ │ 📋 Application Details:                                          │   │  │
│  │ │ • Bus Stop: SLM-001                                              │   │  │
│  │ │ • Location: Tower Road, Sliema                                   │   │  │
│  │ │ • Coordinates: 35.9106, 14.5058                                  │   │  │
│  │ │                                                                  │   │  │
│  │ │ 📝 Submission Notes:                                             │   │  │
│  │ │ "High-traffic location near shopping district. Existing shelter │   │  │
│  │ │  in poor condition. Urgent replacement needed."                  │   │  │
│  │ │                                                                  │   │  │
│  │ │ ✅ Legal Compliance:                                             │   │  │
│  │ │ • Rolling Agreement Acknowledged                                 │   │  │
│  │ │ • Terms & Conditions Accepted                                    │   │  │
│  │ │ • Data Processing Agreement Signed                               │   │  │
│  │ │                                                                  │   │  │
│  │ │ [View Full Details]                                              │   │  │
│  │ │                                                                  │   │  │
│  │ │ ┌──────────────────────────────────────────────────────────┐    │   │  │
│  │ │ │ Authorization Notes (Optional):                           │    │   │  │
│  │ │ │ [Text area for mayor's notes]                             │    │   │  │
│  │ │ └──────────────────────────────────────────────────────────┘    │   │  │
│  │ │                                                                  │   │  │
│  │ │ [✅ AUTHORIZE] [❌ REJECT] [💬 REQUEST MORE INFO]                │   │  │
│  │ └────────────────────────────────────────────────────────────────┘   │  │
│  └──────────────────────────────────────────────────────────────────────┘  │
│                                                                              │
│  [Bulk Actions: Select All | Approve Selected | Reject Selected]            │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 📊 Analytics Dashboard Enhancement

### Performance Metrics View (`/app/analytics`)

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ 📊 ANALYTICS & PERFORMANCE                                                   │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  ┌──────────────────────────────────────────────────────────────────────┐  │
│  │ 📈 WORKFLOW PERFORMANCE                                               │  │
│  │ ┌────────────────────────────────────────────────────────────────┐   │  │
│  │ │ Average Time in Each Stage:                                     │   │  │
│  │ │                                                                  │   │  │
│  │ │ Draft → Mayor:        2.3 days  [████░░░░░░]                    │   │  │
│  │ │ Mayor → Survey:       1.5 days  [███░░░░░░░]                    │   │  │
│  │ │ Survey → Faces:      18.7 days  [████████░░]                    │   │  │
│  │ │ Faces → PA:          12.4 days  [██████░░░░]                    │   │  │
│  │ │ PA → Install:        45.2 days  [██████████] ⚠️ Bottleneck      │   │  │
│  │ │                                                                  │   │  │
│  │ │ Total Average: 79.1 days                                         │   │  │
│  │ └────────────────────────────────────────────────────────────────┘   │  │
│  └──────────────────────────────────────────────────────────────────────┘  │
│                                                                              │
│  ┌──────────────────────────────────────────────────────────────────────┐  │
│  │ 🎯 COMPLETION RATES                                                   │  │
│  │ ┌────────────────────────────────────────────────────────────────┐   │  │
│  │ │ This Month:  3 completed / 8 started = 37.5%                    │   │  │
│  │ │ Last Month:  5 completed / 12 started = 41.7%                   │   │  │
│  │ │ This Year:   45 completed / 98 started = 45.9%                  │   │  │
│  │ │                                                                  │   │  │
│  │ │ [Line chart showing completion trend over time]                 │   │  │
│  │ └────────────────────────────────────────────────────────────────┘   │  │
│  └──────────────────────────────────────────────────────────────────────┘  │
│                                                                              │
│  ┌──────────────────────────────────────────────────────────────────────┐  │
│  │ 🔮 FORECAST                                                           │  │
│  │ Based on current pace:                                                │  │
│  │ • Expected completions this month: 4-5 projects                       │  │
│  │ • Projected year-end total: 52 projects                               │  │
│  │ • Estimated completion date for current pipeline: March 2026          │  │
│  └──────────────────────────────────────────────────────────────────────┘  │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 🎨 Component Library

### Reusable Dashboard Components

1. **StatCard** - Metric display with icon
2. **WorkflowStage** - Pipeline stage indicator
3. **UrgentAlert** - Red alert banner
4. **TaskCard** - Individual task display
5. **ActivityItem** - Timeline activity entry
6. **ProjectCard** - Project summary card
7. **ProgressBar** - Visual progress indicator
8. **StatusBadge** - Colored status indicator
9. **ActionButton** - Primary/secondary actions
10. **FilterBar** - Search and filter controls

### Color-Coded Status System

```
🔴 CRITICAL/URGENT
- Overdue tasks
- Expiring surveys
- Pending mayor approval (>3 days)
- Missing required documents

🟡 WARNING/ATTENTION
- Due soon (within 3 days)
- Pending actions
- In progress items
- Awaiting response

🟢 NORMAL/ON-TRACK
- Scheduled tasks
- Completed items
- Approved applications
- On-time progress

⚪ INACTIVE/COMPLETED
- Archived projects
- Cancelled items
- Historical data
```

---

**Status:** 📋 VISUAL PLAN COMPLETE
**Next:** Create wireframes in Figma/design tool
