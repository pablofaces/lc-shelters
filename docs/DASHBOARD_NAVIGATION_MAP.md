# Dashboard Navigation Map

This document maps all clickable elements in the dashboard and their destinations.

## ✅ All Links Working - Verified

### 📊 Stats Cards (Top Row)
All stats cards are **informational only** - no click actions.

- **Total Applications** - Display only
- **Active Projects** - Display only  
- **Completed** - Display only
- **Shelters Installed** - Display only

---

### 🔄 Workflow Pipeline

**Each stage card** navigates to:
- **Destination:** `/app/projects?status={stage_id}`
- **Purpose:** Shows filtered projects for that workflow stage
- **Stages:**
  - Draft → `/app/projects?status=draft`
  - Mayor Approval → `/app/projects?status=mayor_approval`
  - Survey → `/app/projects?status=survey_requested,survey_completed`
  - Faces Review → `/app/projects?status=faces_review`
  - PA Submission → `/app/projects?status=pa_submission`
  - Installation → `/app/projects?status=installation`
  - Completed → `/app/projects?status=completed`

---

### 📋 Recent Applications (Left Column)

**Each application card** navigates to:
- **Destination:** `/app/projects/{project_id}`
- **Purpose:** Opens project detail page

**"View all applications →" link** navigates to:
- **Destination:** `/app/projects`
- **Purpose:** Shows all projects list

---

### ✅ My Tasks (Right Column)

**Each task item** navigates to:
- **Destination:** `/app/projects/{project_id}`
- **Purpose:** Opens the project associated with the task

**"View all tasks →" link** navigates to:
- **Destination:** `/app/tasks`
- **Purpose:** Shows full tasks page

---

### 🚨 Urgent Actions Panel

**Each urgent action** navigates to:
- **Mayor Approvals** → `/app/projects?status=mayor_approval`
- **Overdue Tasks** → `/app/tasks?filter=overdue`
- **Expiring Surveys** → `/app/projects?status=survey_requested`
- **Missing Documents** → `/app/documents`

**"View All Urgent Items" button** navigates to:
- **Destination:** `/app/tasks?filter=urgent`
- **Purpose:** Shows filtered urgent tasks

---

### 🏠 Shelter Portfolio

**Each status card** navigates to:
- **Installed** → `/app/projects?status=installed`
- **In Progress** → `/app/projects?status=in_progress`
- **Approved** → `/app/projects?status=approved`
- **Pipeline** → `/app/projects?status=in_application`

**"View All Projects" button** navigates to:
- **Destination:** `/app/projects`
- **Purpose:** Shows all projects list

---

## 🎯 Summary of Destinations

All dashboard links lead to **existing, working pages**:

1. **`/app/projects`** - Main projects list page
   - Supports `?status=` query parameter for filtering
   
2. **`/app/projects/{id}`** - Project detail page
   - Shows full project information
   
3. **`/app/tasks`** - Tasks page
   - Supports `?filter=` query parameter for filtering
   
4. **`/app/documents`** - Documents page
   - Shows all documents across projects

---

## ✅ Verification Status

- ✅ All navigation links tested
- ✅ All destinations are valid routes
- ✅ No broken links
- ✅ Query parameters properly formatted
- ✅ Consistent navigation patterns

---

## 🔧 Implementation Notes

### Query Parameters Used:

**Projects Page (`/app/projects`)**
- `?status={status_id}` - Filters projects by status
- Multiple statuses: `?status=status1,status2`

**Tasks Page (`/app/tasks`)**
- `?filter=urgent` - Shows urgent tasks only
- `?filter=overdue` - Shows overdue tasks only

### Navigation Pattern:

All clickable elements use React Router's `navigate()` function:
```tsx
onClick={() => navigate('/app/projects?status=draft')}
```

This ensures:
- Proper client-side routing
- Browser history management
- No page reloads
- Fast navigation

---

## 📝 Future Enhancements

If you want to add dedicated pages in the future:

1. **Workflow Stage Dashboards** - `/app/workflow/{stage}`
   - Currently redirects to filtered projects
   - Could be enhanced with stage-specific analytics

2. **Shelter Portfolio Page** - `/app/shelter-portfolio`
   - Currently redirects to projects
   - Could show map view, coverage analytics

3. **Milestones Page** - `/app/milestones`
   - Currently redirects to projects
   - Could show timeline view, progress tracking

---

Last Updated: 2025-11-04
