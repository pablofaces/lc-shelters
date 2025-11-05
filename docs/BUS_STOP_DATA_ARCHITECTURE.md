# Bus Stop Data Architecture - Complete Information Model

## 📊 Overview
A bus stop accumulates data from multiple sources throughout its lifecycle. This document maps all information that will be displayed on the Bus Stop Detail page.

---

## 🗂️ Data Categories

### 1. **Basic Bus Stop Information** (bus_stop_refs table)
**Source:** Initial database seed / manual entry

- `id` - UUID
- `tm_ref` - Transport Malta reference (e.g., "ATD 01")
- `faces_ref` - Faces reference (e.g., "Att 01")
- `street_name` - Location name
- `locality` - Council area
- `lat` / `lng` - GPS coordinates
- `google_maps_link` - Map URL
- `priority` - Site priority ranking
- `active` - Active/Inactive status
- `installation_status` - Current shelter status
- `notes` - General notes
- `created_at` / `updated_at` - Timestamps

**Display:** Main information card (always visible)

---

### 2. **Traffic & Priority Data** (future integration)
**Source:** TomTom API / Manual refresh

**From `site_traffic_data` table:**
- `traffic_volume` - Daily vehicle count
- `peak_hour_volume` - Rush hour traffic
- `road_classification` - A/B/C road type
- `speed_limit` - Road speed limit
- `traffic_consistency` - Flow consistency score
- `last_updated` - Data freshness
- `is_baseline` - Original vs current data

**From `site_council_priority_scores` table:**
- `passenger_count` - Daily bus passengers
- `accessibility_score` - Elderly/disabled access
- `coverage_score` - Area coverage importance
- `council_priority_tier` - Tier 1-10 ranking
- `calculated_at` - Score date

**From `site_faces_priority_scores` table (Faces only):**
- `commercial_viability_score` - Revenue potential
- `faces_priority_tier` - Tier 1-10 ranking
- `traffic_weight` - Traffic importance (35%)
- `passenger_weight` - Passenger importance (30%)

**Display:** "Traffic & Priority Analysis" tab (collapsible section)

---

### 3. **Survey Data** (surveyor submission)
**Source:** External surveyor via secure link

**From `survey_data` table:**

**Site Measurements:**
- `pavement_width_left` / `pavement_width_right` - Footpath widths
- `carriageway_width` - Road width
- `kerb_height` - Kerb measurement
- `clearance_to_road` - Safety clearance
- `clearance_to_building` - Building clearance
- `clearance_overhead` - Overhead clearance

**Infrastructure:**
- `utility_poles_present` - Pole locations
- `street_furniture` - Benches, bins, etc.
- `drainage_present` - Drainage system
- `lighting_present` - Street lighting

**Trees & Vegetation:**
- `trees_present` - Tree count
- `tree_species` - Species list
- `tree_dbh` - Diameter at breast height
- `tree_rpa` - Root protection area
- `tree_category` - BS 5837 category (A/B/C/U)

**Site Conditions:**
- `ground_conditions` - Surface type
- `slope_gradient` - Site gradient
- `accessibility_notes` - Access issues

**Documents:**
- CAD files (DXF/DWG) - Technical drawings
- PDF reports - Survey report
- Photos (min 3) - North/South/East/West views
- GeoJSON/Shapefile - GIS data

**Display:** "Survey Data" tab with subsections

---

### 4. **Site Evaluation** (Faces review)
**Source:** Faces team evaluation of survey

**From `site_evaluation` table (or project evaluation):**

**Compliance Scores:**
- `pa_malta_compliance` - Planning authority compliance %
- `transport_malta_compliance` - Transport compliance %
- `outdoor_media_compliance` - Advertising compliance %
- `overall_suitability` - Overall site score

**Evaluation Results:**
- `evaluation_status` - Approved/Conditions/Rejected
- `evaluation_notes` - Faces comments
- `conditions` - Approval conditions
- `evaluated_by` - Faces user
- `evaluated_at` - Evaluation date

**Compliance Checklist:**
- ✓ Minimum pavement width (2.0m)
- ✓ Clearance to carriageway (0.5m)
- ✓ No tree RPA conflicts
- ✓ Adequate overhead clearance (2.5m)
- ✓ No utility conflicts
- ✓ Drainage adequate
- ✓ Accessibility compliant

**Display:** "Site Evaluation" tab (Faces only)

---

### 5. **Positioning & Design** (Faces deliverables)
**Source:** Faces technical team

**Documents:**
- Positioning drawings (CAD/PDF)
- Technical specifications
- Installation guidelines
- Material specifications

**Positioning Data:**
- `shelter_position_x` / `shelter_position_y` - Exact placement
- `shelter_orientation` - Facing direction
- `shelter_type` - Model/design selected
- `foundation_type` - Foundation design
- `positioning_notes` - Technical notes
- `positioned_by` - Faces user
- `positioned_at` - Date

**Display:** "Positioning & Design" tab

---

### 6. **Planning Application** (PA Malta)
**Source:** Architect submission + PA Malta

**From `planning_applications` table:**
- `pa_reference` - PA reference number (e.g., PA/12345/2024)
- `application_date` - Submission date
- `architect_firm` - Architect details
- `application_type` - Full/Outline
- `application_status` - Submitted/Approved/Rejected/Pending

**Documents:**
- Planning application forms
- Architectural drawings
- Supporting documents
- PA decision notice

**Decision:**
- `decision_type` - Approved/Refused/Deferred
- `decision_date` - Decision date
- `decision_conditions` - Approval conditions
- `appeal_status` - If appealed

**Display:** "Planning Application" tab

---

### 7. **DNO Application** (Enemalta)
**Source:** DNO submission

**From `dno_applications` table:**
- `dno_reference` - DNO reference number
- `application_date` - Submission date
- `power_requirement` - Electrical needs
- `connection_type` - Connection method
- `application_status` - Pending/Approved/Rejected
- `approval_date` - Approval date
- `installation_date` - Connection date

**Display:** "DNO Application" tab

---

### 8. **Installation** (contractor work)
**Source:** Installation contractor

**From projects table + installation records:**
- `installation_contractor` - Contractor name
- `installation_start_date` - Start date
- `installation_completion_date` - Completion date
- `installation_status` - In Progress/Complete
- `installation_notes` - Work notes
- `defects_noted` - Issues found
- `warranty_start_date` - Warranty start
- `warranty_end_date` - Warranty end

**Documents:**
- As-built drawings
- Installation photos
- Completion certificate
- Warranty documents

**Display:** "Installation" tab

---

### 9. **Associated Projects** (multiple applications)
**Source:** projects table

A bus stop can have MULTIPLE projects over time:
- Initial application (approved/rejected)
- Re-applications (if first rejected)
- Replacement projects (shelter replacement)
- Upgrade projects (shelter upgrades)

**For each project:**
- `project_id` - Unique ID
- `status` - Current workflow status
- `created_at` - Application date
- `updated_at` - Last update
- `created_by` - Applicant
- `tenant_id` - Council

**Display:** "Project History" section (chronological list)

---

### 10. **Maintenance & Operations** (future)
**Source:** Maintenance tracking system

**From `maintenance_records` table (future):**
- `maintenance_type` - Cleaning/Repair/Inspection
- `maintenance_date` - Date performed
- `performed_by` - Contractor/Team
- `issues_found` - Problems identified
- `actions_taken` - Work performed
- `next_maintenance_due` - Next service date

**From `incident_reports` table (future):**
- `incident_type` - Damage/Vandalism/Accident
- `incident_date` - When occurred
- `reported_by` - Reporter
- `severity` - Minor/Major/Critical
- `resolution_status` - Open/In Progress/Resolved
- `resolution_date` - When fixed

**Display:** "Maintenance & Operations" tab

---

### 11. **Documents & Media**
**Source:** Multiple sources throughout lifecycle

**Organized by category:**
- **Survey Documents** - CAD, PDF, photos from surveyor
- **Positioning Documents** - Technical drawings from Faces
- **Planning Documents** - PA application, decision notice
- **DNO Documents** - Electrical application, approval
- **Installation Documents** - As-built, completion cert
- **Maintenance Documents** - Service records, reports
- **Photos** - Chronological photo gallery

**Display:** "Documents" tab with category filters

---

### 12. **Activity Timeline**
**Source:** Aggregated from all activities

**From `activity_log` table:**
- All status changes
- All document uploads
- All evaluations
- All approvals/rejections
- All comments
- All assignments

**Display:** "Activity Timeline" tab (chronological feed)

---

### 13. **Comments & Notes**
**Source:** project_comments table

**Comment types:**
- Internal council notes
- Faces review comments
- Surveyor notes
- Architect notes
- Contractor notes
- Public comments (if applicable)

**Display:** "Comments" tab with filters

---

## 🎨 Proposed UI Structure

### **Tab Layout:**

```
┌─────────────────────────────────────────────────────────┐
│ Bus Stop: Tower Road, Sliema                    [Back] │
│ TM: ATD 01 | Faces: Att 01                             │
├─────────────────────────────────────────────────────────┤
│ [Overview] [Survey] [Evaluation] [Positioning] [PA]    │
│ [DNO] [Installation] [Projects] [Documents] [Timeline] │
├─────────────────────────────────────────────────────────┤
│                                                         │
│ [Active Tab Content]                                    │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

### **Overview Tab (Default):**
- Quick stats cards (4 across)
- Map with location
- Current status
- Latest project
- Recent activity (last 5)

### **Survey Tab:**
- Measurements table
- Infrastructure checklist
- Tree survey data
- Photos gallery
- CAD file viewer (future)

### **Evaluation Tab (Faces only):**
- Compliance scores
- Checklist with pass/fail
- Evaluation notes
- Approval status
- Conditions

### **Positioning Tab:**
- Technical drawings viewer
- Positioning coordinates
- Shelter specifications
- Material list
- Installation notes

### **PA Tab:**
- PA reference and status
- Application timeline
- Decision details
- Conditions list
- Documents

### **DNO Tab:**
- DNO reference and status
- Power requirements
- Connection details
- Approval status
- Documents

### **Installation Tab:**
- Contractor details
- Timeline (start/end dates)
- Progress photos
- Completion certificate
- Warranty info

### **Projects Tab:**
- Chronological list of all projects
- Status badges
- Quick links to project details
- Filter by status

### **Documents Tab:**
- Category filters
- Search
- Grid/List view toggle
- Download all option

### **Timeline Tab:**
- Chronological activity feed
- Filter by type
- User avatars
- Timestamps

---

## 📊 Data Relationships

```
bus_stop_refs (1)
  ├── site_traffic_data (1:many) - versioned traffic data
  ├── site_council_priority_scores (1:1) - council scoring
  ├── site_faces_priority_scores (1:1) - Faces scoring
  ├── projects (1:many) - multiple applications over time
  │     ├── survey_data (1:1) - survey for this project
  │     ├── site_evaluation (1:1) - evaluation for this project
  │     ├── planning_applications (1:1) - PA for this project
  │     ├── dno_applications (1:1) - DNO for this project
  │     ├── documents (1:many) - all project documents
  │     ├── project_comments (1:many) - all comments
  │     └── activity_log (1:many) - all activities
  ├── maintenance_records (1:many) - future
  └── incident_reports (1:many) - future
```

---

## 🎯 Implementation Priority

### **Phase 1 (Current):**
- ✅ Basic bus stop info
- ✅ Associated projects list
- ✅ Location map
- ✅ Quick stats

### **Phase 2 (Next):**
- Survey data display
- Documents tab
- Activity timeline
- Comments section

### **Phase 3 (Future):**
- Traffic & priority data
- Site evaluation display
- Positioning data
- Planning application tracking

### **Phase 4 (Future):**
- DNO application tracking
- Installation tracking
- Maintenance records
- Incident reports

---

## 💾 Storage Estimates

**Per Bus Stop (fully populated):**
- Database records: ~50 rows across tables
- Documents: ~50-100 files (CAD, PDF, photos)
- Storage: ~200-500 MB per bus stop
- **Total for 2000 bus stops:** ~400 GB - 1 TB

**Optimization:**
- Use Supabase Storage for files
- Compress photos
- Archive old projects
- Lazy load tabs

---

## 🔐 Access Control

**By Role:**
- **Council Users:** See their locality's bus stops, all tabs except Faces-only
- **Faces Users:** See all bus stops, all tabs including evaluation
- **Public:** No access (future: read-only basic info)
- **Surveyors:** No access (use external portal)
- **Architects:** No access (use external portal)

**By Tab:**
- Overview: All authenticated users
- Survey: All authenticated users
- Evaluation: Faces only
- Positioning: All authenticated users
- PA: All authenticated users
- DNO: All authenticated users
- Installation: All authenticated users
- Projects: All authenticated users
- Documents: All authenticated users (filtered by permissions)
- Timeline: All authenticated users

---

## 📝 Next Steps

1. **Implement tab navigation** in BusStopDetail.tsx
2. **Create tab components** for each section
3. **Add data fetching** for each tab (lazy load)
4. **Design document viewer** component
5. **Build activity timeline** component
6. **Add photo gallery** component
7. **Implement filters** for documents and timeline

---

**Status:** Architecture defined, ready for phased implementation
