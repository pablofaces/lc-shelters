# PLANNING APPLICATION WORKFLOW - DEPLOYMENT GUIDE
**Version:** 1.0  
**Date:** October 24, 2025  
**Status:** Ready for Deployment

---

## 📋 PRE-DEPLOYMENT CHECKLIST

### **1. Files Created (21 Total)**
- [x] 4 database migrations
- [x] 3 TypeScript entity modules
- [x] 8 React components
- [x] 1 route update
- [x] 5 documentation files

### **2. Database Requirements**
- [x] Supabase project active
- [x] Database connection available
- [x] Migration tools configured
- [x] Backup created (recommended)

### **3. Environment Variables**
```env
VITE_SUPABASE_URL=https://dmejdxjbvzltxwrafdub.supabase.co
VITE_SUPABASE_ANON_KEY=<your-anon-key>
```

---

## 🚀 DEPLOYMENT STEPS

### **STEP 1: Deploy Database Migrations**

**Order is critical - deploy in this exact sequence:**

```bash
# 1. Positioning Package System
psql -h db.dmejdxjbvzltxwrafdub.supabase.co \
  -U postgres \
  -d postgres \
  -f supabase/migrations/20241024_positioning_system.sql

# 2. Architect Invitations
psql -h db.dmejdxjbvzltxwrafdub.supabase.co \
  -U postgres \
  -d postgres \
  -f supabase/migrations/20241024_architect_invitations.sql

# 3. Planning Applications
psql -h db.dmejdxjbvzltxwrafdub.supabase.co \
  -U postgres \
  -d postgres \
  -f supabase/migrations/20241024_planning_applications.sql

# 4. Activity Logging Integration
psql -h db.dmejdxjbvzltxwrafdub.supabase.co \
  -U postgres \
  -d postgres \
  -f supabase/migrations/20241024_activity_logging_integration.sql
```

**Or using Supabase CLI:**
```bash
supabase db push
```

---

### **STEP 2: Regenerate TypeScript Types**

```bash
npx supabase gen types typescript \
  --project-id dmejdxjbvzltxwrafdub \
  > src/integrations/supabase/types.ts
```

This will resolve all TypeScript lint errors related to:
- New tables (positioning_packages, architect_invitations, planning_applications, pa_status_history)
- New RPC functions (12 total)
- New database types

---

### **STEP 3: Update Project Status Enum**

**Manual SQL to add new statuses:**

```sql
-- Add new statuses to projects table
ALTER TABLE projects 
DROP CONSTRAINT IF EXISTS projects_status_check;

ALTER TABLE projects 
ADD CONSTRAINT projects_status_check 
CHECK (status IN (
  -- Existing statuses
  'DRAFT',
  'AWAITING_FACES_APPROVAL',
  'SURVEY_REQUESTED',
  'SURVEY_COMPLETED',
  
  -- NEW: Positioning statuses
  'POSITIONING_PACKAGE_SENT',
  'COUNCIL_EVALUATING_POSITIONING',
  'POSITIONING_APPROVED',
  'POSITIONING_REJECTED',
  
  -- NEW: Architect statuses
  'ARCHITECT_INVITED',
  'ARCHITECT_DRAFT_SUBMITTED',
  'PA_DRAFT_APPROVED',
  'PA_DRAFT_AMENDMENTS_REQUESTED',
  
  -- NEW: Planning statuses
  'PA_SUBMITTED',
  'PA_UNDER_REVIEW',
  'PA_ADDITIONAL_INFO_REQUESTED',
  'PA_PENDING_DECISION',
  'PA_APPROVED',
  'PA_APPROVED_WITH_CONDITIONS',
  'PA_REFUSED',
  
  -- Existing statuses (keep all existing ones)
  'APPROVED',
  'REJECTED',
  'IN_PROGRESS',
  'COMPLETED'
));
```

---

### **STEP 4: Update Document Categories**

```sql
-- Add new document categories
ALTER TABLE documents 
DROP CONSTRAINT IF EXISTS documents_category_check;

ALTER TABLE documents 
ADD CONSTRAINT documents_category_check 
CHECK (category IN (
  -- Existing categories
  'site_photo',
  'survey_report',
  'technical_drawing',
  'planning_document',
  'photos',
  
  -- NEW: Positioning categories
  'faces_positioning_cad',
  'faces_positioning_pdf',
  'faces_positioning_documentation',
  
  -- NEW: Architect categories
  'architect_pa_application',
  'architect_site_plans',
  'architect_floor_plans',
  'architect_elevations',
  'architect_sections',
  'architect_supporting_docs',
  
  -- NEW: Planning categories
  'planning_application',
  'planning_decision_notice',
  'planning_additional_info',
  
  -- Keep all existing categories
  'other'
));
```

---

### **STEP 5: Build Frontend**

```bash
# Install dependencies (if needed)
npm install

# Build for production
npm run build

# Or start development server
npm run dev
```

---

### **STEP 6: Verify Deployment**

**Database Verification:**
```sql
-- Check tables exist
SELECT table_name FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN (
  'positioning_packages',
  'architect_invitations',
  'architect_draft_reviews',
  'planning_applications',
  'pa_status_history'
);

-- Check RPC functions exist
SELECT routine_name FROM information_schema.routines 
WHERE routine_schema = 'public' 
AND routine_name LIKE '%positioning%' 
OR routine_name LIKE '%architect%' 
OR routine_name LIKE '%pa_%';

-- Verify RLS policies
SELECT tablename, policyname FROM pg_policies 
WHERE tablename IN (
  'positioning_packages',
  'architect_invitations',
  'planning_applications'
);
```

**Frontend Verification:**
- [ ] No TypeScript errors
- [ ] All components render
- [ ] Routes accessible
- [ ] Supabase connection working

---

## 🧪 TESTING CHECKLIST

### **Phase 1: Positioning Package**
- [ ] Faces can upload positioning package
- [ ] Files stored in Supabase Storage
- [ ] Council receives task notification
- [ ] Council can view/download files
- [ ] Council can approve positioning
- [ ] Council can reject positioning
- [ ] Status updates correctly
- [ ] Activity logged in timeline

### **Phase 2: Architect Portal**
- [ ] Council can invite architect
- [ ] Email sent with magic link
- [ ] Architect can access portal
- [ ] Architect can download Faces package
- [ ] Architect can upload draft
- [ ] Council can review draft
- [ ] Faces can review draft
- [ ] Both approvals required
- [ ] Amendment requests work
- [ ] Activity logged in timeline

### **Phase 3: PA Application**
- [ ] Council can submit to PA Malta
- [ ] PA reference captured
- [ ] Status tracking works
- [ ] Consultation tracking works
- [ ] Additional info requests tracked
- [ ] Decision upload works
- [ ] Conditions management works
- [ ] Activity logged in timeline

---

## 🔒 SECURITY VERIFICATION

### **RLS Policies:**
```sql
-- Test as Council user
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claims TO '{"sub": "council-user-id"}';

-- Should see own projects only
SELECT * FROM positioning_packages;
SELECT * FROM architect_invitations;
SELECT * FROM planning_applications;

-- Test as Faces user
SET LOCAL request.jwt.claims TO '{"sub": "faces-user-id"}';

-- Should see all projects
SELECT * FROM positioning_packages;
SELECT * FROM architect_invitations;
SELECT * FROM planning_applications;
```

### **Function Security:**
- [ ] All RPC functions use SECURITY DEFINER
- [ ] User authentication checked
- [ ] Tenant membership verified
- [ ] Proper error handling

---

## 📊 MONITORING

### **Key Metrics to Track:**
1. **Positioning Packages**
   - Packages created per week
   - Average review time
   - Approval vs rejection rate

2. **Architect Invitations**
   - Invitations sent per week
   - Portal access rate
   - Draft submission time
   - Approval rate

3. **PA Applications**
   - Applications submitted per week
   - Average processing time
   - Consultation response time
   - Approval rate

### **Database Queries:**
```sql
-- Positioning package stats
SELECT 
  status,
  COUNT(*) as count,
  AVG(EXTRACT(EPOCH FROM (council_approved_at - submitted_at))/86400) as avg_days
FROM positioning_packages
GROUP BY status;

-- Architect invitation stats
SELECT 
  status,
  COUNT(*) as count,
  AVG(EXTRACT(EPOCH FROM (draft_submitted_at - invited_at))/86400) as avg_days
FROM architect_invitations
GROUP BY status;

-- PA application stats
SELECT 
  current_status,
  COUNT(*) as count,
  AVG(EXTRACT(EPOCH FROM (pa_decision_date - pa_submitted_date))) as avg_days
FROM planning_applications
GROUP BY current_status;
```

---

## 🐛 TROUBLESHOOTING

### **Common Issues:**

**1. TypeScript Errors After Deployment**
```bash
# Regenerate types
npx supabase gen types typescript \
  --project-id dmejdxjbvzltxwrafdub \
  > src/integrations/supabase/types.ts

# Restart dev server
npm run dev
```

**2. RPC Function Not Found**
```sql
-- Check function exists
SELECT routine_name, routine_definition 
FROM information_schema.routines 
WHERE routine_name = 'your_function_name';

-- Re-run migration if missing
\i supabase/migrations/20241024_xxx.sql
```

**3. RLS Policy Blocking Access**
```sql
-- Check policies
SELECT * FROM pg_policies 
WHERE tablename = 'your_table_name';

-- Test as specific user
SET ROLE authenticated;
SET request.jwt.claims TO '{"sub": "user-id"}';
SELECT * FROM your_table;
```

**4. File Upload Fails**
- Check Storage bucket exists: `documents`
- Verify Storage policies allow uploads
- Check file size limits (50MB default)
- Verify CORS settings

---

## 📝 POST-DEPLOYMENT TASKS

### **Immediate (Day 1):**
- [ ] Monitor error logs
- [ ] Test all workflows with real users
- [ ] Verify email notifications (if implemented)
- [ ] Check task creation
- [ ] Verify activity logging

### **Week 1:**
- [ ] Gather user feedback
- [ ] Monitor performance metrics
- [ ] Check database query performance
- [ ] Verify storage usage
- [ ] Review security logs

### **Month 1:**
- [ ] Analyze usage statistics
- [ ] Optimize slow queries
- [ ] Add missing features from Phase 4
- [ ] Implement email notifications
- [ ] Add dashboard widgets

---

## 🎯 SUCCESS CRITERIA

### **Technical:**
- ✅ All migrations deployed successfully
- ✅ No TypeScript errors
- ✅ All RPC functions working
- ✅ RLS policies enforced
- ✅ Activity logging functional
- ✅ Task creation working

### **Functional:**
- ✅ Users can complete positioning workflow
- ✅ Users can complete architect workflow
- ✅ Users can complete PA tracking workflow
- ✅ All approvals working correctly
- ✅ File uploads/downloads working
- ✅ Status transitions correct

### **Performance:**
- ✅ Page load < 2 seconds
- ✅ File upload < 30 seconds
- ✅ Database queries < 500ms
- ✅ No memory leaks
- ✅ Responsive on mobile

---

## 📞 SUPPORT

### **If Issues Arise:**
1. Check browser console for errors
2. Check Supabase logs
3. Verify database migrations
4. Test RLS policies
5. Review this deployment guide

### **Rollback Plan:**
```sql
-- If needed, drop new tables
DROP TABLE IF EXISTS pa_status_history CASCADE;
DROP TABLE IF EXISTS planning_applications CASCADE;
DROP TABLE IF EXISTS architect_draft_reviews CASCADE;
DROP TABLE IF EXISTS architect_invitations CASCADE;
DROP TABLE IF EXISTS positioning_packages CASCADE;

-- Drop new functions
DROP FUNCTION IF EXISTS log_planning_activity CASCADE;
-- ... (drop all new functions)
```

---

## ✅ DEPLOYMENT COMPLETE

Once all steps are completed and verified:
- [ ] Mark deployment as successful
- [ ] Document any issues encountered
- [ ] Update team on new features
- [ ] Schedule training sessions
- [ ] Plan Phase 4 implementation

**Deployment Status:** Ready ✅  
**Estimated Deployment Time:** 2-3 hours  
**Risk Level:** Low (additive changes only)
