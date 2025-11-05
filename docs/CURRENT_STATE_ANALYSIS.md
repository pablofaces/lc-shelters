# Current State Analysis - Malta Bus Stop Platform
## Pre-Implementation Assessment (Phase 0)

**Date:** November 5, 2025  
**Purpose:** Comprehensive codebase analysis as required by Stat.md implementation brief  
**Status:** ⚠️ CRITICAL - Read this BEFORE implementing any changes from Stat.md

---

## Executive Summary

### 🚨 CRITICAL FINDINGS

1. **Architecture Mismatch**: The implementation brief assumes **Next.js**, but the codebase uses **React + Vite**
2. **Extensive Existing Features**: ~75% of proposed features already implemented
3. **Multi-Tenancy Exists**: Comprehensive tenant system with RLS already in place
4. **Rich Feature Set**: Surveyor module, traffic priority, OSM enrichment, comments/tasks all exist

### ⚠️ Implementation Impact

**DO NOT** follow the Stat.md spec blindly. It assumes:
- ❌ Next.js (actual: React + Vite)
- ❌ Empty codebase (actual: mature application)
- ❌ Basic bus stop tracking (actual: comprehensive workflow system)

---

## 1. Technology Stack Review

### Frontend Stack (ACTUAL vs SPEC)

| Component | Spec Assumes | Actual Implementation |
|-----------|--------------|---------------------|
| Framework | Next.js (App Router) | **React 18 + Vite** |
| Routing | Next.js Router | **React Router v6** |
| State | TBD | **TanStack React Query** |
| UI Library | TBD | **shadcn/ui + Radix UI** |
| Styling | Tailwind | ✅ Tailwind CSS |
| Forms | Unknown | **React Hook Form + Zod** |
| Build Tool | Next.js | **Vite** |

### Backend Stack ✅

- **Supabase** (PostgreSQL + Auth + Storage + Edge Functions)
- **RLS Policies** (comprehensive multi-tenancy)
- **Repository Pattern** (11+ repositories implemented)

### Key Dependencies

```json
{
  "@supabase/supabase-js": "^2.76.1",
  "@tanstack/react-query": "^5.83.0",
  "react-router-dom": "^6.30.1",
  "react-hook-form": "^7.61.1",
  "zod": "^3.25.76",
  "lucide-react": "^0.462.0",
  "papaparse": "^5.5.3"
}
```

---

## 2. Database Schema Analysis

### Existing Core Tables ✅

| Table | Status | Description |
|-------|--------|-------------|
| `tenants` | ✅ EXISTS | Multi-tenant organizations (Faces + Councils) |
| `tenant_members` | ✅ EXISTS | User-tenant associations with roles |
| `tenant_visibility` | ✅ EXISTS | Cross-tenant access control |
| `bus_stop_refs` | ✅ EXISTS | Bus stop reference data (NOT `bus_stops`) |
| `localities` | ✅ EXISTS | Malta localities reference |
| `projects` | ✅ EXISTS | Main workflow entity |
| `documents` | ✅ EXISTS | File attachments with versioning |
| `document_versions` | ✅ EXISTS | Document history |
| `progress_log` | ✅ EXISTS | Status change audit trail |
| `shelters` | ✅ EXISTS | Installed shelter tracking |
| `activity_log` | ✅ EXISTS | Comprehensive audit logging |
| `project_comments` | ✅ EXISTS | Threading, tasks, mentions |
| `comment_mentions` | ✅ EXISTS | @mention tracking |
| `comment_reactions` | ✅ EXISTS | Comment reactions (helpful/resolved/important) |
| `auto_task_rules` | ✅ EXISTS | Auto-task creation rules |
| `notification_log` | ✅ EXISTS | Email notification tracking |
| `failed_jobs` | ✅ EXISTS | Background job error handling |
| `invites` | ✅ EXISTS | User invitation system |

### Advanced Feature Tables ✅

| Table | Status | Feature |
|-------|--------|---------|
| `surveyor_invitations` | ✅ EXISTS | External surveyor workflow |
| `survey_data` | ✅ EXISTS | 35+ survey measurements |
| `survey_extension_requests` | ✅ EXISTS | Deadline extensions |
| `architect_invitations` | ✅ EXISTS | Architect portal integration |
| `planning_applications` | ✅ EXISTS | PA tracking |
| `positioning_data` | ✅ EXISTS | Shelter positioning |
| `osm_enrichment_data` | ✅ EXISTS | OpenStreetMap data |
| `site_location_intelligence` | ✅ EXISTS | Commercial viability scores |
| `osm_job_queue` | ✅ EXISTS | Background enrichment jobs |
| `potential_sites` | ✅ EXISTS | Traffic priority sites |
| `site_traffic_data` | ✅ EXISTS | TomTom traffic data |
| `scoring_weights_config` | ✅ EXISTS | Configurable scoring |
| `faq_categories` | ✅ EXISTS | Help/FAQ system |
| `faq_items` | ✅ EXISTS | FAQ content |

### ⚠️ Spec Comparison - Tables That DON'T MATCH

| Spec Table | Actual Table | Action Required |
|------------|--------------|-----------------|
| `organizations` | `tenants` | ✅ USE `tenants` |
| `user_profiles` | `tenant_members` | ✅ USE `tenant_members` |
| `bus_stops` | `bus_stop_refs` | ✅ USE `bus_stop_refs` |
| `stop_infrastructure` | ❌ MISSING | ⚠️ Consider creating |
| `stop_commercial_context` | Partial in `site_location_intelligence` | ⚠️ May need extension |
| `stop_viability_scores` | Partial in `site_location_intelligence` | ⚠️ May need extension |
| `external_api_matches` | ❌ MISSING | ⚠️ Consider creating |
| `data_conflicts` | ❌ MISSING | ⚠️ Consider creating |
| `api_request_logs` | ❌ MISSING | ⚠️ Consider creating |
| `correlation_analysis` | ❌ MISSING | ⚠️ Consider creating |
| `malta_localities` | `localities` | ✅ USE `localities` |

---

## 3. Authentication & User Management

### Current Implementation ✅

```typescript
// Uses Supabase Auth
// User table: tenant_members (NOT user_profiles)
// Roles: 'Owner' | 'Admin' | 'User' | 'Mayor'
// Tenant types: 'Faces' | 'Local Council' | 'Regional Council'
```

### Multi-Tenancy Model ✅

```typescript
interface Tenant {
  id: string;
  name: string;
  type: TenantType; // 'Faces' | 'Local Council' | 'Regional Council'
  locality_id?: string; // Link to localities table
  active: boolean;
  settings: Record<string, any>;
}

interface TenantMember {
  tenant_id: string;
  user_id: string;
  role: Role; // 'Owner' | 'Admin' | 'User' | 'Mayor'
  active: boolean;
  can_create_internal_comments?: boolean;
}
```

### RLS Policies Status

- ✅ Comprehensive RLS on all core tables
- ✅ Tenant isolation enforced at database level
- ✅ Role-based access control
- ✅ Cross-tenant visibility system (`tenant_visibility` table)

---

## 4. Repository Pattern Analysis

### Existing Repositories ✅

| Repository | Location | Status | Methods |
|------------|----------|--------|---------|
| `ProjectRepository` | `src/infra/repositories/` | ✅ FULL | CRUD + search + filters |
| `BusStopRepository` | `src/infra/repositories/` | ✅ FULL | CRUD + locality filters |
| `DocumentRepository` | `src/infra/repositories/` | ✅ FULL | Upload + versioning |
| `TenantRepository` | `src/infra/repositories/` | ✅ FULL | Multi-tenancy ops |
| `CommentRepository` | `src/infra/repositories/` | ✅ FULL | Threading + tasks |
| `ActivityLogRepository` | `src/infra/repositories/` | ✅ FULL | Audit trail |
| `NotificationRepository` | `src/infra/repositories/` | ✅ FULL | Email tracking |
| `OSMEnrichmentRepository` | `src/infra/repositories/` | ✅ FULL | OSM data ops |
| `LocationIntelligenceRepository` | `src/infra/repositories/` | ✅ FULL | Commercial scores |
| `OSMJobQueueRepository` | `src/infra/repositories/` | ✅ FULL | Background jobs |
| `SiteRepository` | `src/infrastructure/repositories/` | ✅ FULL | Traffic priority |

### Repository Pattern

- ✅ Interface-based design (`IProjectRepository`, etc.)
- ✅ Supabase client abstraction
- ✅ Error handling with `Result<T>` type
- ✅ Multi-tenancy built into all queries
- ❌ NO base repository class (each repository is standalone)

---

## 5. API Integration Analysis

### External APIs

| API | Status | Implementation |
|-----|--------|----------------|
| OpenStreetMap Overpass | ✅ INTEGRATED | `osm-enrich-site` Edge Function |
| Google Places | ⚠️ PARTIAL | Columns exist, no active integration |
| TomTom Traffic | ✅ SCHEMA READY | Tables exist, integration pending |
| Malta Transport | ❌ MISSING | No integration |

### Edge Functions Deployed

- ✅ `osm-enrich-site` - OpenStreetMap data enrichment
- ✅ `send-email` - Email notifications (Resend)
- ✅ `send-surveyor-email` - Surveyor invitations

### API Key Management

- ✅ Environment variables via `.env`
- ✅ Supabase secrets for Edge Functions
- ❌ No rate limiting implementation visible
- ❌ No API request logging table (spec suggests this)

---

## 6. Frontend Architecture

### Project Structure

```
src/
├── components/          # Reusable UI components
│   ├── admin/          # Admin-only components
│   ├── dashboard/      # Dashboard widgets
│   ├── project/        # Project-specific components
│   └── ui/             # shadcn/ui components
├── domain/
│   ├── entities/       # TypeScript interfaces
│   └── interfaces/     # Repository interfaces
├── infra/
│   └── repositories/   # Data access layer
├── infrastructure/     # Legacy? (duplicate repositories)
├── hooks/              # React custom hooks
├── lib/                # Utilities (supabase client, etc.)
├── pages/
│   ├── app/            # Protected pages
│   ├── auth/           # Authentication pages
│   └── external/       # Public pages (surveyor, architect)
├── services/           # Business logic services
└── utils/              # Helper functions
```

### Routing ⚠️

- **Uses React Router v6** (NOT Next.js)
- Routes defined in `src/main.tsx` or route config file
- Protected routes via auth guards

### State Management ✅

- **TanStack React Query** for server state
- Custom hooks for data fetching (`useProject`, `useBusStops`, etc.)
- No global state management (Redux, Zustand, etc.)
- React Context for auth/tenant context

### UI Components ✅

- **shadcn/ui** (Radix UI primitives)
- **Lucide React** icons
- **Tailwind CSS** styling
- Custom components:
  - Dashboard widgets (WorkflowPipeline, UrgentActionsPanel, TaskWindow, etc.)
  - Project forms and dialogs
  - Document management UI
  - Comment/task system
  - Bus stop portfolio/detail pages

---

## 7. Bus Stop Feature Analysis

### Current Implementation ✅

- **Bus Stop List Page**: `/app/bus-stops`
  - Photo card grid layout
  - Status filtering
  - Search by TM ref, street, locality
  - Tenant locality filtering (councils see only their locality)
  
- **Bus Stop Detail Page**: `/app/bus-stops/:id`
  - 5 tabs: Overview, Survey, Projects, Documents, Timeline
  - Map integration
  - Document viewer
  - Activity feed
  
- **Dashboard Widget**: `BusStopPortfolio`
  - Status-based grouping
  - Click-through navigation

### Data Model

```typescript
interface BusStopRef {
  id: string;
  tm_ref: string;           // Malta Transport reference
  faces_ref: string;        // Faces internal reference
  tenant_id: string;
  street_name: string;
  locality: string;
  lat: number;
  lng: number;
  priority: number;
  active: boolean;
  notes?: string;
}
```

### Enrichment Status

- ✅ **OSM Enrichment**: Tables exist, Edge Function deployed
- ✅ **Location Intelligence**: Commercial scores, POI counts
- ⚠️ **Google Places**: Schema ready, no active enrichment
- ❌ **Infrastructure Data**: Not systematically collected

---

## 8. Existing Features (Already Implemented)

### ✅ Complete Features

1. **Multi-Tenant System**
   - Faces NGO + Local/Regional Councils
   - RLS policies
   - Cross-tenant visibility

2. **Project Workflow**
   - Status machine with 20+ states
   - Mayor approval workflow
   - Progress tracking
   - Document management

3. **Surveyor Module** (98% complete)
   - External surveyor invitations
   - 30-day secure links
   - Survey data entry (35+ measurements)
   - CAD/PDF upload
   - Site evaluation

4. **Comment System**
   - Threading (3 levels)
   - Task conversion
   - @mentions
   - Internal/External visibility
   - Auto-task rules

5. **Task Management**
   - Tasks page
   - Priority/status filtering
   - Due date tracking
   - Assignment system

6. **Activity Logging**
   - Comprehensive audit trail
   - Timeline visualization
   - User/tenant attribution

7. **Notification System**
   - Email notifications (Resend)
   - Delivery tracking
   - Failed job recovery

8. **Dashboard System**
   - Workflow pipeline visualization
   - Urgent actions panel
   - Task widgets
   - Activity feed
   - Portfolio summary

9. **Document Management**
   - File upload (multiple categories)
   - Versioning
   - Preview/download
   - Storage integration

10. **OSM Enrichment**
    - Background job queue
    - Location intelligence scoring
    - POI counting
    - Road infrastructure data

### ⚠️ Partial Features

1. **Google Places Integration**
   - Schema ready
   - No active enrichment

2. **Traffic Priority System**
   - Database schema complete
   - TomTom integration pending

3. **Architect Portal**
   - Invitation system exists
   - Portal partially implemented

4. **Planning Application Tracking**
   - Tables exist
   - UI incomplete

---

## 9. Gap Analysis: Spec vs Reality

### Features That EXIST (Do NOT rebuild)

- ✅ Multi-tenancy system
- ✅ User authentication
- ✅ Bus stop database (`bus_stop_refs`)
- ✅ Project management
- ✅ Document management
- ✅ Workflow system
- ✅ Repository pattern
- ✅ OSM enrichment

### Features That DON'T EXIST (May implement)

From Stat.md spec:

| Feature | Status | Priority |
|---------|--------|----------|
| `stop_infrastructure` table | ❌ MISSING | 🔴 HIGH - Infrastructure scoring |
| `stop_commercial_context` table | ⚠️ PARTIAL | 🟡 MEDIUM - Extend `site_location_intelligence` |
| `external_api_matches` table | ❌ MISSING | 🟡 MEDIUM - Google Places tracking |
| `data_conflicts` table | ❌ MISSING | 🟢 LOW - Conflict resolution |
| `api_request_logs` table | ❌ MISSING | 🟢 LOW - API monitoring |
| `site_assessments` table | ❌ MISSING | 🟡 MEDIUM - Physical site visits |
| `correlation_analysis` table | ❌ MISSING | 🟢 LOW - Analytics |
| Google Places active enrichment | ❌ MISSING | 🔴 HIGH - Commercial context |
| Malta Transport API integration | ❌ MISSING | 🟡 MEDIUM - Passenger data |
| Opposite stop detection | ❌ MISSING | 🟡 MEDIUM - Stop pairing |
| Batch validation system | ❌ MISSING | 🟢 LOW - Data quality |
| CPM calculation engine | ❌ MISSING | 🔴 HIGH - Commercial viability |
| Impression calculations | ❌ MISSING | 🔴 HIGH - ROI metrics |

---

## 10. Architecture Adaptations Required

### Critical Differences

| Aspect | Spec Assumes | Reality | Adaptation Needed |
|--------|--------------|---------|-------------------|
| Framework | Next.js | React + Vite | ✅ Use React Router patterns |
| Routing | App Router | React Router | ✅ Use `<Route>` components |
| Data Fetching | Server Components | TanStack Query | ✅ Use `useQuery` hooks |
| API Routes | Next.js API Routes | Supabase Edge Functions | ✅ Use Edge Functions |
| File Structure | Next.js convention | Vite convention | ✅ Keep existing structure |
| User Table | `user_profiles` | `tenant_members` | ✅ USE `tenant_members` |
| Bus Stop Table | `bus_stops` | `bus_stop_refs` | ✅ USE `bus_stop_refs` |
| Org Table | `organizations` | `tenants` | ✅ USE `tenants` |

---

## 11. Implementation Recommendations

### ✅ DO

1. **Use Existing Tables**: `tenants`, `bus_stop_refs`, `tenant_members`
2. **Extend Repositories**: Add methods, don't replace
3. **Follow Vite Patterns**: Not Next.js patterns
4. **Use React Router**: Not Next.js routing
5. **Match shadcn/ui Style**: Existing component library
6. **Integrate with TanStack Query**: Use `useQuery` pattern
7. **Create Missing Tables**: `stop_infrastructure`, `external_api_matches`, etc.
8. **Build on OSM System**: Extend existing enrichment

### ❌ DON'T

1. **Don't Use Next.js Patterns**: This is Vite + React Router
2. **Don't Rename Tables**: Use existing names
3. **Don't Replace Repositories**: Extend them
4. **Don't Break Multi-Tenancy**: Respect RLS
5. **Don't Ignore Existing Features**: 75% already built
6. **Don't Create Duplicate Systems**: Check what exists first

---

## 12. Next Steps

### Phase 1: Complete Analysis (This Week)

- [x] Export database schema
- [x] Document existing tables
- [x] List repositories
- [x] Map UI components
- [x] Review authentication
- [ ] Document all RLS policies
- [ ] Map all existing routes
- [ ] Audit API integrations

### Phase 2: Create Integration Plan (Next Week)

- [ ] Map spec features to existing code
- [ ] Identify gaps
- [ ] Plan database migrations
- [ ] Design API enrichment pipeline
- [ ] Plan UI enhancements

### Phase 3: Implement Missing Features (3-4 Weeks)

- [ ] `stop_infrastructure` table + repository
- [ ] Google Places integration
- [ ] CPM calculation engine
- [ ] Impression calculation service
- [ ] Infrastructure scoring algorithm
- [ ] Commercial viability scoring

---

## 13. Critical Success Factors

1. ✅ **Respect Existing Architecture**: React + Vite, NOT Next.js
2. ✅ **Preserve Multi-Tenancy**: Don't break RLS
3. ✅ **Extend, Don't Replace**: 75% already implemented
4. ✅ **Use Existing Naming**: `bus_stop_refs`, not `bus_stops`
5. ✅ **Match UI Patterns**: shadcn/ui + Tailwind
6. ✅ **Test Backward Compatibility**: Ensure nothing breaks

---

## 14. Risk Assessment

### 🔴 HIGH RISK

- Following Stat.md spec blindly (assumes Next.js)
- Renaming existing tables (breaks existing code)
- Replacing working repositories (data loss risk)

### 🟡 MEDIUM RISK

- Adding infrastructure scoring (complex algorithm)
- Google Places API costs (need budget approval)
- Cross-tenant data conflicts (RLS complexity)

### 🟢 LOW RISK

- Adding new tables (additive changes)
- Extending repositories (backward compatible)
- New UI components (isolated changes)

---

## Conclusion

**This codebase is a MATURE APPLICATION** with extensive features already implemented. The Stat.md implementation brief assumes an empty Next.js project, which is **fundamentally incorrect**.

### Implementation Strategy

1. ✅ **Use this analysis** as source of truth
2. ✅ **Adapt spec to reality** (not vice versa)
3. ✅ **Extend existing code** (don't rebuild)
4. ✅ **Focus on gaps** (infrastructure scoring, Google Places, CPM calculations)
5. ✅ **Preserve architecture** (React + Vite, not Next.js)

### Approval Required Before Implementation

- [ ] Review this analysis with team
- [ ] Approve adapted implementation plan
- [ ] Budget approval for Google Places API
- [ ] Confirm traffic/commercial scoring algorithms

---

**Status:** ✅ Phase 0 Analysis Complete  
**Next:** Phase 1 - Create Adapted Implementation Plan  
**Blocked By:** Team review and approval
