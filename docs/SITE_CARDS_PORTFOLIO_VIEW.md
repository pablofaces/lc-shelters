# Site Cards / Shelter Portfolio View - Design Specification

## 🎯 Concept Overview

**Purpose:** Provide a visual, geographic-centric view of all bus shelter sites organized by installation status, complementing the workflow-centric dashboard.

**Key Insight:** Councils think in terms of **physical locations** and **installed assets**, not just abstract project statuses. This view bridges the gap between project management and asset management.

---

## 📊 Site Status Categories

### **1. Installed & Active** 🟢
- Shelter is installed and operational
- Has installation date
- May have warranty info, maintenance records
- **Status:** `INSTALLED`, `COMPLETE`

### **2. Installation In Progress** 🟡
- Site approved, installation scheduled or underway
- Has installation date scheduled
- **Status:** `INSTALL_SCHEDULED`, `INSTALL_IN_PROGRESS`, `CIVIL_WORKS_IN_PROGRESS`, `CIVIL_WORKS_DONE`

### **3. Approved - Awaiting Installation** 🔵
- All approvals complete, waiting for scheduling
- **Status:** `FACES_APPROVED`, `DNO_APPROVED`, `PA_APPROVED`, `CERTIFIED`

### **4. In Application Process** 🟠
- Project exists but not yet approved
- **Status:** All workflow statuses from `DRAFT` to `PA_UNDER_REVIEW`

### **5. No Shelter / Potential Sites** ⚪
- Bus stops without any shelter project
- Could be from `bus_stop_refs` table with no linked project
- Potential expansion opportunities

### **6. Rejected / Shelved** 🔴
- Applications that were rejected or shelved
- **Status:** `FACES_REJECTED`, `PA_REFUSED`, `POSITIONING_REJECTED`

---

## 🎨 Visual Design Options

### **Option A: Card Grid View** (Recommended)
```
┌─────────────────────────────────────────────────────────────────────────────┐
│ 🏠 SHELTER PORTFOLIO                                    [Map View] [List]   │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  ┌─ Filters ────────────────────────────────────────────────────────────┐  │
│  │ Status: [All ▼]  Locality: [All ▼]  Search: [________]              │  │
│  └──────────────────────────────────────────────────────────────────────┘  │
│                                                                              │
│  ┌─ INSTALLED & ACTIVE (12) ─────────────────────────────────────────┐    │
│  │ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐              │    │
│  │ │ 📍 SLM-001│ │ 📍 SLM-002│ │ 📍 VLT-015│ │ 📍 MST-008│              │    │
│  │ │ Tower Rd  │ │ Main St   │ │ Republic  │ │ Merchants │              │    │
│  │ │ Sliema    │ │ Sliema    │ │ Valletta  │ │ Valletta  │              │    │
│  │ │           │ │           │ │           │ │           │              │    │
│  │ │ 🟢 Active │ │ 🟢 Active │ │ 🟢 Active │ │ 🟢 Active │              │    │
│  │ │ 2023-05-12│ │ 2023-06-20│ │ 2024-01-15│ │ 2024-03-08│              │    │
│  │ │ [View]    │ │ [View]    │ │ [View]    │ │ [View]    │              │    │
│  │ └──────────┘ └──────────┘ └──────────┘ └──────────┘              │    │
│  │ [Show All 12 →]                                                    │    │
│  └────────────────────────────────────────────────────────────────────┘    │
│                                                                              │
│  ┌─ INSTALLATION IN PROGRESS (3) ────────────────────────────────────┐    │
│  │ ┌──────────┐ ┌──────────┐ ┌──────────┐                            │    │
│  │ │ 📍 SLM-015│ │ 📍 ATD-003│ │ 📍 QRM-012│                            │    │
│  │ │ Bay St    │ │ Main Sq   │ │ Coast Rd  │                            │    │
│  │ │ Sliema    │ │ Attard    │ │ Qormi     │                            │    │
│  │ │           │ │           │ │           │                            │    │
│  │ │ 🟡 Install│ │ 🟡 Civil  │ │ 🟡 Sched  │                            │    │
│  │ │ Due: 15/11│ │ In Prog   │ │ Due: 20/11│                            │    │
│  │ │ [View]    │ │ [View]    │ │ [View]    │                            │    │
│  │ └──────────┘ └──────────┘ └──────────┘                            │    │
│  └────────────────────────────────────────────────────────────────────┘    │
│                                                                              │
│  ┌─ APPROVED - AWAITING INSTALLATION (5) ───────────────────────────┐    │
│  │ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐│    │
│  │ │ 📍 SLM-020│ │ 📍 VLT-025│ │ 📍 MST-030│ │ 📍 ATD-012│ │ 📍 QRM-018││    │
│  │ │ [Show All 5 →]                                                  │    │
│  │ └────────────────────────────────────────────────────────────────┘    │
│  └────────────────────────────────────────────────────────────────────┘    │
│                                                                              │
│  ┌─ IN APPLICATION PROCESS (8) ──────────────────────────────────────┐    │
│  │ [Collapsed - Click to expand]                                      │    │
│  └────────────────────────────────────────────────────────────────────┘    │
│                                                                              │
│  ┌─ NO SHELTER (45) ──────────────────────────────────────────────────┐    │
│  │ [Collapsed - Click to expand]                                      │    │
│  └────────────────────────────────────────────────────────────────────┘    │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

### **Option B: Map View** (Alternative)
```
┌─────────────────────────────────────────────────────────────────────────────┐
│ 🗺️ SHELTER MAP                                         [Card View] [List]   │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │                      [Interactive Map]                               │   │
│  │                                                                       │   │
│  │    🟢 = Installed (12)                                               │   │
│  │    🟡 = In Progress (3)                                              │   │
│  │    🔵 = Approved (5)                                                 │   │
│  │    🟠 = In Application (8)                                           │   │
│  │    ⚪ = No Shelter (45)                                              │   │
│  │    🔴 = Rejected (2)                                                 │   │
│  │                                                                       │   │
│  │    [Click markers for details]                                       │   │
│  │                                                                       │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                                                              │
│  ┌─ LEGEND & FILTERS ──────────────────────────────────────────────────┐   │
│  │ ☑ Installed  ☑ In Progress  ☑ Approved  ☐ In Application           │   │
│  │ ☐ No Shelter  ☐ Rejected                                            │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

### **Option C: List View** (Compact)
```
┌─────────────────────────────────────────────────────────────────────────────┐
│ 📋 SHELTER LIST                                        [Card View] [Map]    │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  Status              | Bus Stop  | Location           | Date       | Action │
│  ────────────────────┼───────────┼────────────────────┼────────────┼────────│
│  🟢 Installed        | SLM-001   | Tower Rd, Sliema   | 2023-05-12 | [View] │
│  🟢 Installed        | SLM-002   | Main St, Sliema    | 2023-06-20 | [View] │
│  🟡 Install Sched    | SLM-015   | Bay St, Sliema     | Due: 15/11 | [View] │
│  🟡 Civil Works      | ATD-003   | Main Sq, Attard    | In Prog    | [View] │
│  🔵 Approved         | SLM-020   | Coast Rd, Sliema   | Pending    | [View] │
│  🟠 Survey Stage     | VLT-030   | Republic, Valletta | Draft      | [View] │
│  ⚪ No Shelter       | SLM-099   | Beach Rd, Sliema   | -          | [+New] │
│  🔴 Rejected         | MST-050   | Old St, Mosta      | 2024-02-15 | [View] │
│                                                                              │
│  [Export CSV] [Filter] [Sort]                                               │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 🏗️ Site Card Component Design

### **Individual Site Card**
```
┌────────────────────────────┐
│ 📍 SLM-001                 │
│ ───────────────────────────│
│ Tower Road                 │
│ Sliema                     │
│                            │
│ 🟢 Installed & Active      │
│ Installed: 12/05/2023      │
│                            │
│ 📊 Details:                │
│ • Model: Standard 2.5m     │
│ • Serial: SH-2023-0145     │
│ • Warranty: Until 05/2028  │
│                            │
│ 🔧 Last Maintenance:       │
│ 15/10/2024 - Routine       │
│                            │
│ [View Project] [Maintain]  │
└────────────────────────────┘
```

### **Card States by Status**

#### **Installed (Green)**
- Installation date
- Shelter model & serial
- Warranty expiry
- Last maintenance date
- Actions: View, Schedule Maintenance

#### **In Progress (Yellow)**
- Installation scheduled date
- Installer name
- Progress percentage
- Days until installation
- Actions: View, Contact Installer

#### **Approved (Blue)**
- Approval date
- Next step (schedule install)
- Days since approval
- Actions: View, Schedule Install

#### **In Application (Orange)**
- Current workflow stage
- Days in current stage
- Next action required
- Actions: View Project, Take Action

#### **No Shelter (Gray)**
- Bus stop details
- Passenger count (if available)
- Priority score (if available)
- Actions: Create Application

#### **Rejected (Red)**
- Rejection date
- Rejection reason
- Who rejected
- Actions: View Details, Reapply

---

## 📍 Integration with Dashboard

### **Option 1: Dedicated Portfolio Page** (Recommended)
**Route:** `/app/shelter-portfolio`

**Navigation:**
- Add to sidebar: "Shelter Portfolio" with building icon
- Add to main dashboard as widget with preview

**Main Dashboard Widget:**
```
┌─────────────────────────────────────────────────────────────┐
│ 🏠 SHELTER PORTFOLIO SUMMARY                                │
├─────────────────────────────────────────────────────────────┤
│ ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐           │
│ │ 🟢 12   │ │ 🟡 3    │ │ 🔵 5    │ │ 🟠 8    │           │
│ │Installed│ │Progress │ │Approved │ │Pipeline │           │
│ └─────────┘ └─────────┘ └─────────┘ └─────────┘           │
│                                                             │
│ ⚪ 45 bus stops without shelters                           │
│                                                             │
│ [View Full Portfolio →]                                     │
└─────────────────────────────────────────────────────────────┘
```

### **Option 2: Dashboard Tab**
Add tabs to main dashboard:
- **Overview** (current dashboard)
- **Workflow** (pipeline view)
- **Portfolio** (site cards)
- **Map** (geographic view)

### **Option 3: Hybrid Approach** (Best)
- Main dashboard has **Portfolio Summary Widget**
- Clicking opens **dedicated Portfolio Page**
- Portfolio page has **Card/Map/List toggle**
- Each card links to **Project Detail page**

---

## 🗺️ Map Integration

### **Map Features:**
1. **Color-coded markers** by status
2. **Cluster markers** when zoomed out
3. **Click marker** → Show site card popup
4. **Filter by status** (toggle layers)
5. **Search by location**
6. **Draw radius** around selected site
7. **Export map** as PDF/image

### **Map Libraries:**
- **Mapbox GL JS** (recommended) - Beautiful, fast, customizable
- **Leaflet** (alternative) - Open source, lighter weight
- **Google Maps** (fallback) - Familiar but costly

### **Data Points:**
- Bus stop coordinates (lat/lng)
- Status color
- Site name
- Quick stats

---

## 📊 Data Structure

### **Site Card Data Model**
```typescript
interface SiteCard {
  // Bus Stop Info
  bus_stop_id: string
  tm_ref: string
  street_name: string
  locality: string
  lat: number
  lng: number
  
  // Status Info
  status: SiteStatus
  status_category: 'installed' | 'in_progress' | 'approved' | 'in_application' | 'no_shelter' | 'rejected'
  
  // Project Info (if exists)
  project_id?: string
  project_status?: ProjectStatus
  created_at?: string
  
  // Shelter Info (if installed)
  shelter_id?: string
  install_date?: string
  shelter_model?: string
  serial_number?: string
  warranty_expires_at?: string
  last_maintenance_date?: string
  
  // Installation Info (if in progress)
  installation_scheduled_date?: string
  installer_name?: string
  installation_progress?: number
  
  // Metrics
  passenger_count?: number
  priority_score?: number
  
  // Actions Available
  available_actions: string[]
}

type SiteStatus = 
  | 'installed'
  | 'install_scheduled'
  | 'install_in_progress'
  | 'approved_awaiting_install'
  | 'in_application'
  | 'no_shelter'
  | 'rejected'
```

### **API Endpoints**
```typescript
// Get all sites for tenant with status categorization
GET /api/sites/portfolio
Response: {
  installed: SiteCard[]
  in_progress: SiteCard[]
  approved: SiteCard[]
  in_application: SiteCard[]
  no_shelter: SiteCard[]
  rejected: SiteCard[]
  summary: {
    total_bus_stops: number
    installed_count: number
    in_progress_count: number
    approved_count: number
    in_application_count: number
    no_shelter_count: number
    rejected_count: number
  }
}

// Get map data (lighter payload)
GET /api/sites/map
Response: {
  markers: {
    id: string
    lat: number
    lng: number
    status: SiteStatus
    label: string
  }[]
}

// Get single site details
GET /api/sites/:bus_stop_id
Response: SiteCard
```

---

## 🎯 User Workflows

### **Workflow 1: Council Reviews Portfolio**
1. Navigate to Shelter Portfolio page
2. See summary stats at top
3. Browse installed shelters (green cards)
4. Check shelters needing maintenance
5. Review in-progress installations
6. Identify bus stops without shelters

### **Workflow 2: Planning New Applications**
1. Switch to "No Shelter" tab
2. Sort by passenger count (high to low)
3. Filter by locality
4. Click "Create Application" on high-priority stop
5. Start new project workflow

### **Workflow 3: Monitoring Installations**
1. Switch to "In Progress" tab
2. See installation dates
3. Check which are overdue
4. Contact installer if needed
5. Update installation status

### **Workflow 4: Geographic Planning**
1. Switch to Map view
2. See geographic distribution
3. Identify coverage gaps
4. Plan next applications strategically
5. Export map for council meeting

---

## 🎨 Component Architecture

### **Components to Build:**

1. **ShelterPortfolio.tsx** (Main page)
   - Tab navigation (Card/Map/List)
   - Filter bar
   - Summary stats
   - View switcher

2. **SiteCard.tsx** (Individual card)
   - Status-specific layouts
   - Action buttons
   - Expandable details
   - Click to project detail

3. **SiteCardGrid.tsx** (Grid layout)
   - Responsive grid
   - Category sections
   - Expand/collapse
   - Lazy loading

4. **SiteMap.tsx** (Map view)
   - Mapbox integration
   - Marker clustering
   - Popup cards
   - Filter controls

5. **SiteList.tsx** (Table view)
   - Sortable columns
   - Filterable
   - Export to CSV
   - Bulk actions

6. **PortfolioSummary.tsx** (Dashboard widget)
   - Summary stats
   - Mini preview
   - Link to full page

---

## 📈 Analytics & Insights

### **Portfolio Metrics:**
- **Coverage Rate:** Installed shelters / Total bus stops
- **Installation Rate:** Shelters installed per month
- **Application Success Rate:** Approved / Total applications
- **Average Time to Install:** From approval to installation
- **Maintenance Compliance:** On-time maintenance %

### **Insights Panel:**
```
┌─────────────────────────────────────────────────────────────┐
│ 📊 PORTFOLIO INSIGHTS                                       │
├─────────────────────────────────────────────────────────────┤
│ • Coverage: 28 shelters / 73 bus stops (38%)                │
│ • Installation Rate: 2.3 shelters/month (last 6 months)     │
│ • At current rate: Full coverage by March 2027              │
│ • High-priority sites without shelter: 12                   │
│ • Shelters needing maintenance: 3                           │
│ • Warranty expiring soon: 2 (within 6 months)               │
└─────────────────────────────────────────────────────────────┘
```

---

## 🚀 Implementation Plan

### **Phase 1: Data Layer** (3 days)
- Create SiteCard data model
- Build API endpoint for portfolio data
- Aggregate data from projects, shelters, bus_stops
- Add status categorization logic

### **Phase 2: Card View** (4 days)
- Build SiteCard component
- Build SiteCardGrid component
- Build PortfolioSummary widget
- Add to main dashboard

### **Phase 3: List View** (2 days)
- Build SiteList component
- Add sorting/filtering
- Add CSV export
- Add bulk actions

### **Phase 4: Map View** (5 days)
- Integrate Mapbox
- Build SiteMap component
- Add marker clustering
- Add popup cards
- Add filter controls

### **Phase 5: Polish** (2 days)
- Responsive design
- Loading states
- Error handling
- Performance optimization

**Total: 16 days (3 weeks)**

---

## 💡 Advanced Features (Future)

1. **Maintenance Scheduler**
   - Calendar view of maintenance
   - Auto-reminders
   - Maintenance history

2. **Asset Management**
   - Shelter condition tracking
   - Photo documentation
   - Damage reports
   - Replacement planning

3. **Predictive Analytics**
   - Predict maintenance needs
   - Identify high-risk shelters
   - Optimize replacement schedule

4. **Public Portal**
   - Show installed shelters to public
   - Report issues
   - Request new shelters

5. **Mobile App**
   - Field inspection app
   - Photo upload
   - GPS verification
   - Offline mode

---

## ✅ Success Criteria

- ✅ All bus stops visible in portfolio
- ✅ Status categorization accurate
- ✅ Card/Map/List views functional
- ✅ Filters and search work
- ✅ Links to project details work
- ✅ Mobile responsive
- ✅ Loads in <3 seconds
- ✅ User satisfaction >85%

---

**Status:** 📋 SPECIFICATION COMPLETE - READY FOR REVIEW
**Recommendation:** Start with **Card View** (Phase 2) as it provides immediate value
**Next:** Get stakeholder feedback on design direction
