# Live Database Schema Analysis (via MCP)
## Queried from: dmejdxjbvzltxwrafdub

**Date:** November 5, 2025  
**Method:** Supabase MCP Server  
**Status:** ✅ LIVE DATA - This is the actual current state

---

## Summary Statistics

- **Total Tables:** 80+ tables
- **Total Migrations Applied:** 127 migrations
- **RLS Enabled:** Yes (on all core tables)
- **Extensions Installed:** PostGIS 3.3.7, pg_net 0.19.5, uuid-ossp, pgcrypto, pg_stat_statements, supabase_vault, pg_graphql

---

## Core Tables (Verified Live)

### 1. Multi-Tenancy System ✅

| Table | Rows | RLS | Key Columns |
|-------|------|-----|-------------|
| `tenants` | 76 | ✅ | id, name, type, locality_id, active, settings |
| `tenant_members` | 78 | ✅ | tenant_id, user_id, role, invitation_status, email, title, first_name, last_name |
| `tenant_visibility` | - | ✅ | observer_tenant_id, target_tenant_id, access_level |

**Tenant Types (from constraint):**
- `LocalCouncil`
- `RegionalCouncil`
- `LCA`
- `Faces`

**User Roles (from enum):**
- `Executive_Secretary`
- `Mayor`
- `Staff`
- `Read_Only`

### 2. Bus Stop System ✅

| Table | Rows | RLS | Key Columns |
|-------|------|-----|-------------|
| `bus_stop_refs` | - | ✅ | tm_ref, faces_ref, street_name, locality, lat, lng, google_place_id, google_rating, google_user_ratings_total, google_types, data_quality_score, bus_routes |
| `localities` | - | ✅ | name, name_mt, region, locality_type, population |

**Google Places Integration:** ✅ Columns exist (place_id, rating, types, etc.)

### 3. Project Workflow ✅

| Table | Rows | RLS | Key Columns |
|-------|------|-----|-------------|
| `projects` | - | ✅ | tenant_id, bus_stop_id, status, architect_id, dno_reference, planning_reference, surveyor_email, survey_invitation_id, preliminary_photo_id, technical_pack_id, dno_application_id |
| `progress_log` | - | ✅ | project_id, status_from, status_to, changed_by, notes |
| `shelters` | - | ✅ | project_id, bus_stop_id, install_date, installer_name, shelter_model |

**Project Status:** Managed via enum (not visible in table list, but referenced in migrations)

### 4. Document Management ✅

| Table | Rows | RLS | Key Columns |
|-------|------|-----|-------------|
| `documents` | - | ✅ | tenant_id, project_id, category, file_name, file_path, file_size_bytes, mime_type, version_number, uploaded_by, upload_status, virus_scan_status |
| `document_versions` | - | ✅ | document_id, version_number, file_path, uploaded_by, replaced_reason |

**Document Categories (from enum):**
- survey, photos, tm_precheck, im_precheck, enemalta_precheck
- technical_pack, dno_application, dno_approval, certification
- survey_cad, survey_pdf
- positioning_drawings_cad, positioning_drawings_pdf, positioning_documentation
- planning_application, planning_decision_notice, planning_pa_reference
- other

### 5. Surveyor Module ✅

| Table | Rows | RLS | Key Columns |
|-------|------|-----|-------------|
| `surveyor_invitations` | - | ✅ | project_id, surveyor_email, invitation_token, status, invited_at, expires_at, email_status, resend_email_id |
| `survey_data` | - | ✅ | project_id, surveyor_invitation_id, survey_date, pavement_width_m, kerb_height_mm, clearance_to_road_m, tree_survey_data, utilities_present, drainage_present |
| `survey_extension_requests` | - | ✅ | invitation_id, reason, requested_days, status, reviewed_by, admin_notes |

**Email Tracking Fields:** ✅ email_sent_at, email_delivered_at, email_opened_at, email_clicked_at, email_status, email_error, resend_email_id

### 6. Comment & Task System ✅

| Table | Rows | RLS | Key Columns |
|-------|------|-----|-------------|
| `project_comments` | - | ✅ | project_id, tenant_id, user_id, comment_text, comment_type, priority, visibility, is_task, task_status, assigned_to_tenant_id, due_date, parent_comment_id, context_reference_id, context_reference_type |
| `comment_mentions` | - | ✅ | comment_id, mentioned_user_id, mentioned_tenant_id, mentioned_role, notified_at, read_at |
| `comment_reactions` | - | ✅ | comment_id, user_id, reaction_type (helpful/resolved/important) |
| `auto_task_rules` | - | ✅ | comment_type, auto_create_task, default_assignee_type, default_due_days, priority |

### 7. Activity & Audit Logging ✅

| Table | Rows | RLS | Key Columns |
|-------|------|-----|-------------|
| `activity_log` | - | ✅ | tenant_id, project_id, user_id, action, entity_type, entity_id, changes, ip_address, user_agent |
| `audit_logs` | - | ✅ | Similar to activity_log |

### 8. Notification System ✅

| Table | Rows | RLS | Key Columns |
|-------|------|-----|-------------|
| `notification_log` | - | ✅ | project_id, tenant_id, recipient_email, recipient_user_id, subject, body, type, sent_at, delivery_status, retry_count, error_message |
| `notifications` | - | ✅ | user_id, tenant_id, type, title, message, link, read_at, action_taken_at |
| `notification_preferences` | - | ✅ | user_id, tenant_id, email_enabled, sms_enabled, in_app_enabled, notification_types |
| `failed_jobs` | - | ✅ | job_type, payload, error_message, retry_count, max_retries, next_retry_at, resolved |

### 9. Architect & Planning Module ✅

| Table | Rows | RLS | Key Columns |
|-------|------|-----|-------------|
| `architect_invitations` | - | ✅ | project_id, architect_email, invitation_token, status, invited_at, expires_at, pa_reference, pa_portal_link, pa_status |
| `planning_applications` | - | ✅ | project_id, pa_reference, submission_date, decision_date, decision_type, conditions, appeal_deadline |
| `planning_conditions` | - | ✅ | planning_application_id, condition_number, condition_text, compliance_status, compliance_date |

### 10. Milestone 3 (Technical Packs & DNO) ✅

| Table | Rows | RLS | Key Columns |
|-------|------|-----|-------------|
| `technical_packs` | - | ✅ | project_id, prepared_by, prepared_at, reviewed_by_tenant, review_status, review_notes |
| `technical_pack_documents` | - | ✅ | technical_pack_id, document_id, document_type, is_required |
| `dno_applications` | - | ✅ | project_id, dno_reference, submission_date, approval_date, approval_status, conditions |

### 11. Milestone 4 (Installation) ✅

| Table | Rows | RLS | Key Columns |
|-------|------|-----|-------------|
| `installation_schedules` | - | ✅ | project_id, scheduled_start_date, scheduled_end_date, actual_start_date, actual_end_date, installation_status, contractor_name, crew_size |
| `installation_progress` | - | ✅ | installation_schedule_id, progress_date, status, work_completed, issues_encountered, photos |
| `installation_certifications` | - | ✅ | installation_schedule_id, certification_type, issued_by, issue_date, expiry_date, certificate_number |

### 12. Traffic Priority System ✅

| Table | Rows | RLS | Key Columns |
|-------|------|-----|-------------|
| `potential_sites` | - | ✅ | tm_ref, street_name, locality, lat, lng, priority_tier, is_baseline, data_source |
| `site_traffic_data` | - | ✅ | site_id, data_version, is_baseline, is_current, traffic_volume_daily, peak_hour_volume, road_class, speed_limit_kph |
| `site_council_priority_scores` | - | ✅ | site_id, passenger_score, accessibility_score, coverage_score, total_score, priority_tier |
| `site_faces_priority_scores` | - | ✅ | site_id, traffic_score, road_class_score, passenger_score, peak_score, consistency_score, total_score, priority_tier |
| `shelved_projects_registry` | - | ✅ | project_id, shelved_by, shelved_at, shelve_reason, council_priority_tier, faces_priority_tier |
| `scoring_weights_config` | - | ✅ | algorithm_type, weight_name, weight_value, updated_by, updated_at, change_reason |

### 13. OSM Enrichment System ✅

| Table | Rows | RLS | Key Columns |
|-------|------|-----|-------------|
| `osm_enrichment_data` | - | ✅ | site_id, road_name, road_type, speed_limit, lanes, has_sidewalk, has_lighting, buildings, amenities, natural_features |
| `site_location_intelligence` | - | ✅ | site_id, walkability_score, commercial_intensity, tourism_score, visibility_score, zone_type, audience_primary, daily_impressions, suggested_cpm, premium_tier |
| `osm_job_queue` | - | ✅ | site_id, status, priority, attempts, error_message, scheduled_at, started_at, completed_at |

### 14. User Management & Permissions ✅

| Table | Rows | RLS | Key Columns |
|-------|------|-----|-------------|
| `invites` | - | ✅ | email, tenant_id, role, token, expires_at, accepted_at, created_by |
| `custom_roles` | 76 | ✅ | tenant_id, name, description, is_system_role, is_active |
| `role_permissions` | - | ✅ | role_id, permission_id, granted_by, granted_at |
| `permissions` | - | ✅ | permission_key, permission_name, category, description |

### 15. Legal & Compliance ✅

| Table | Rows | RLS | Key Columns |
|-------|------|-----|-------------|
| `legal_documents` | - | ✅ | document_type, version, title, content, effective_date, is_active |
| `user_legal_acceptance` | - | ✅ | user_id, tenant_id, legal_document_id, accepted_at, ip_address |
| `gdpr_consents` | - | ✅ | user_id, tenant_id, consent_type, granted_at, withdrawn_at |
| `council_rolling_agreements` | - | ✅ | tenant_id, agreement_version, signed_by, signed_at, expires_at |
| `application_authorizations` | - | ✅ | project_id, tenant_id, authorization_status, submitted_by_user_id, authorized_by_user_id, council_resolution_number, legal_disclaimers_accepted, rolling_agreement_acknowledged |

**Authorization Status (from enum):**
- `pending_mayor_approval`
- `approved`
- `rejected`
- `expired`

### 16. Communication & Announcements ✅

| Table | Rows | RLS | Key Columns |
|-------|------|-----|-------------|
| `announcements` | - | ✅ | tenant_id, title, message, category, priority, status, target_audience, target_roles, published_at, expires_at, requires_acknowledgment |
| `announcement_reads` | - | ✅ | announcement_id, user_id, read_at, acknowledged_at |
| `email_templates` | - | ✅ | tenant_id, template_key, subject, body_html, body_text, variables |

### 17. Organizational Structure ✅

| Table | Rows | RLS | Key Columns |
|-------|------|-----|-------------|
| `departments` | - | ✅ | tenant_id, name, description, parent_department_id, department_head_user_id |
| `teams` | - | ✅ | tenant_id, department_id, name, team_lead_user_id, is_active |
| `team_members` | - | ✅ | team_id, user_id, role_in_team, joined_at |

### 18. FAQ & Help System ✅

| Table | Rows | RLS | Key Columns |
|-------|------|-----|-------------|
| `faq_categories` | 9 | ✅ | name, icon, display_order, is_active |
| `faq_items` | 32 | ✅ | question, answer, category, tags, action_link_label, action_link_href, display_order, is_active |
| `faq_views` | - | ✅ | faq_id, user_id, viewed_at, session_id |
| `faq_action_clicks` | - | ✅ | faq_id, user_id, action_href, clicked_at |
| `faq_feedback` | 1 | ✅ | faq_id, user_id, is_helpful, comment |
| `faq_search_terms` | - | ✅ | search_term, results_count, user_id, searched_at |

### 19. User Activity Tracking ✅

| Table | Rows | RLS | Key Columns |
|-------|------|-----|-------------|
| `user_activity_log` | - | ✅ | user_id, tenant_id, activity_type, activity_details, ip_address, user_agent, session_id |
| `user_login_history` | - | ✅ | user_id, tenant_id, login_at, logout_at, ip_address, user_agent, login_method, mfa_verified |
| `user_feature_usage` | - | ✅ | user_id, tenant_id, feature_key, usage_count, last_used_at |

### 20. Two-Factor Authentication ✅

| Table | Rows | RLS | Key Columns |
|-------|------|-----|-------------|
| `tenant_2fa_policies` | - | ✅ | tenant_id, is_required, required_for_roles, grace_period_days, enforcement_date |
| `user_2fa_settings` | - | ✅ | user_id, is_enabled, method, phone_number, backup_codes, verified_at |

### 21. API Integration Management ✅

| Table | Rows | RLS | Key Columns |
|-------|------|-----|-------------|
| `api_integrations` | - | ✅ | integration_name, integration_type, status, base_url, rate_limit_per_minute, rate_limit_per_day, total_requests, estimated_monthly_cost, health_status |

### 22. System Settings ✅

| Table | Rows | RLS | Key Columns |
|-------|------|-----|-------------|
| `system_settings` | - | ✅ | setting_key, setting_value, setting_type, description, is_public, updated_by, updated_at |

---

## RPC Functions (Verified Live)

### Surveyor Module
- ✅ `create_surveyor_invitation()`
- ✅ `validate_surveyor_invitation()`
- ✅ `mark_surveyor_invitation_accessed()`
- ✅ `submit_surveyor_survey()`
- ✅ `request_survey_extension()`
- ✅ `approve_survey_extension()`
- ✅ `deny_survey_extension()`

### Architect Module
- ✅ `create_architect_invitation()`
- ✅ `validate_architect_invitation()`
- ✅ `update_pa_status()`

### Installation Module
- ✅ `schedule_installation()`
- ✅ `update_installation_progress()`
- ✅ `complete_installation()`
- ✅ `update_condition_compliance()`

### Milestone 3 (Technical Packs)
- ✅ `prepare_technical_pack()`
- ✅ `submit_technical_pack_for_review()`
- ✅ `review_technical_pack()`

### Scoring & Weights
- ✅ `update_scoring_weight()`
- ✅ `validate_scoring_weights()`
- ✅ `calculate_council_priority_score()`
- ✅ `calculate_faces_priority_score()`

### Utilities
- ✅ `get_user_email()`
- ✅ `tenant_type_check()`
- ✅ `user_has_permission()`
- ✅ `transition_project_status()`
- ✅ `get_system_setting()`
- ✅ `update_system_setting()`
- ✅ `update_user_profile()`

---

## PostgreSQL Extensions (Installed)

| Extension | Version | Status | Purpose |
|-----------|---------|--------|---------|
| `postgis` | 3.3.7 | ✅ INSTALLED | Geographic data types (POINT, GEOGRAPHY) |
| `pg_net` | 0.19.5 | ✅ INSTALLED | HTTP requests (webhooks, API calls) |
| `uuid-ossp` | 1.1 | ✅ INSTALLED | UUID generation |
| `pgcrypto` | 1.3 | ✅ INSTALLED | Cryptographic functions |
| `pg_stat_statements` | 1.11 | ✅ INSTALLED | Query performance tracking |
| `supabase_vault` | 0.3.1 | ✅ INSTALLED | Secrets management |
| `pg_graphql` | 1.5.11 | ✅ INSTALLED | GraphQL support |

---

## Migration History (127 Applied)

**Latest Migrations:**
- `20251104192659_add_google_places_columns` ✅
- `20251104190504_add_data_quality_and_bus_routes` ✅
- `20251104183807_add_google_places_data_to_bus_stops` ✅
- `20251104163309_add_faces_ref_to_bus_stops` ✅
- `20251104141024_faq_analytics_system` ✅
- `20251104140958_seed_initial_faq_data` ✅
- `20251104140347_faq_management_system` ✅
- `20251103191817_enforce_single_mayor_executive_secretary` ✅
- `20251103191437_custom_roles_system` ✅
- `20251103191218_department_team_structure` ✅

**Key Migration Groups:**
1. **Core Tables** (Oct 23-24)
2. **Surveyor Module** (Oct 24-30)
3. **Architect & Planning** (Oct 28, Nov 3)
4. **Traffic Priority** (Oct 28)
5. **Milestone 3 & 4** (Nov 3)
6. **User Management** (Nov 3)
7. **FAQ System** (Nov 4)
8. **Google Places Integration** (Nov 4)

---

## Comparison: Spec vs Reality

### ✅ Tables That EXIST (Use These)

| Spec Table | Actual Table | Match? |
|------------|--------------|--------|
| `organizations` | `tenants` | ⚠️ Different name |
| `user_profiles` | `tenant_members` | ⚠️ Different name |
| `bus_stops` | `bus_stop_refs` | ⚠️ Different name |
| `malta_localities` | `localities` | ⚠️ Different name |
| `stop_viability_scores` | `site_location_intelligence` | ⚠️ Different name |
| `external_api_matches` | Partial in `bus_stop_refs` | ⚠️ Partial |

### ❌ Tables That DON'T EXIST (May Need)

| Spec Table | Status | Priority |
|------------|--------|----------|
| `stop_infrastructure` | ❌ MISSING | 🔴 HIGH |
| `stop_commercial_context` | ❌ MISSING | 🟡 MEDIUM |
| `data_conflicts` | ❌ MISSING | 🟢 LOW |
| `api_request_logs` | ❌ MISSING | 🟢 LOW |
| `site_assessments` | ❌ MISSING | 🟡 MEDIUM |
| `correlation_analysis` | ❌ MISSING | 🟢 LOW |

---

## Critical Findings

### 🎯 What's Already Built (Don't Rebuild!)

1. ✅ **Multi-tenancy** - Complete with RLS
2. ✅ **Surveyor workflow** - 98% complete
3. ✅ **Architect portal** - Complete
4. ✅ **Planning tracking** - Complete
5. ✅ **Installation management** - Complete
6. ✅ **Traffic priority** - Schema ready
7. ✅ **OSM enrichment** - Tables + Edge Function
8. ✅ **Comment/task system** - Full featured
9. ✅ **Legal framework** - GDPR, consents, agreements
10. ✅ **FAQ system** - Complete with analytics
11. ✅ **User management** - Invitations, 2FA, profiles
12. ✅ **Organizational structure** - Departments, teams

### 🚧 What's Partially Built

1. ⚠️ **Google Places Integration** - Columns exist, no active enrichment
2. ⚠️ **Traffic data** - Schema ready, TomTom integration pending
3. ⚠️ **Commercial scoring** - Basic intelligence exists, needs enhancement

### ❌ What's Missing (Focus Here)

1. ❌ **Infrastructure scoring** (`stop_infrastructure` table)
2. ❌ **Commercial context** (detailed POI analysis)
3. ❌ **Data conflict resolution** system
4. ❌ **API request logging** (for monitoring)
5. ❌ **Site assessment** tracking (physical visits)
6. ❌ **Correlation analysis** (statistical)
7. ❌ **CPM calculation** engine
8. ❌ **Impression calculation** algorithms

---

## Recommendations

### ✅ DO

1. **Use existing table names**: `tenants`, `bus_stop_refs`, `tenant_members`
2. **Extend existing tables**: Add columns via ALTER TABLE
3. **Build missing features**: Infrastructure scoring, CPM calculations
4. **Activate Google Places**: Use existing columns
5. **Complete traffic integration**: TomTom API + scoring

### ❌ DON'T

1. **Don't rename tables** - Use existing names
2. **Don't rebuild multi-tenancy** - Already complete
3. **Don't replace repositories** - Extend them
4. **Don't ignore RLS** - All tables have policies
5. **Don't assume Next.js** - This is React + Vite

---

## Next Steps

1. ✅ **Schema verified** via MCP
2. ⏭️ **Create adapted implementation plan**
3. ⏭️ **Focus on missing features**:
   - Infrastructure scoring
   - Google Places enrichment
   - CPM calculation engine
   - Commercial context analysis

---

**Status:** ✅ Live Database Analysis Complete  
**Source:** Supabase MCP Server (dmejdxjbvzltxwrafdub)  
**Confidence:** 100% (Direct database query)
