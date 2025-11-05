# FAQ System Deployment Guide

## Overview
The FAQ Management system allows Faces admins to create and manage help center content with categories, tags, and action links.

## Database Migration

### Step 1: Run Migration
Execute the migration in Supabase Dashboard:
```bash
# Migration file: supabase/migrations/20241104_create_faq_tables.sql
```

This creates:
- `faq_categories` table - FAQ categories with icons and ordering
- `faq_items` table - FAQ questions/answers with metadata
- RLS policies (public read for active FAQs, Faces admin full access)
- Seed data (6 default categories + 5 sample FAQs)

### Step 2: Regenerate Types
After running the migration, regenerate Supabase types:
```bash
npm run generate-types
# or
npx supabase gen types typescript --project-id YOUR_PROJECT_ID > src/integrations/supabase/types.ts
```

### Step 3: Remove Type Assertions
Once types are regenerated, update `FAQManagement.tsx`:
- Remove `as any` from `.from()` calls
- Remove `as unknown as FAQItem[]` type assertions
- Types will be properly inferred

## Features

### Admin Interface (`/app/admin/faq`)
- **Create/Edit/Delete FAQs**
- **Toggle Active/Inactive**
- **Category Management**
- **Tag System**
- **Action Links** (optional buttons in FAQ items)
- **Display Order Control**

### User Interface (Future)
- Public FAQ page at `/help` or `/faq`
- Category filtering
- Tag-based search
- Action buttons for relevant FAQs

## Database Schema

### faq_categories
```sql
- id: UUID (PK)
- name: TEXT (unique)
- icon: TEXT (Lucide icon name)
- display_order: INTEGER
- is_active: BOOLEAN
```

### faq_items
```sql
- id: UUID (PK)
- question: TEXT
- answer: TEXT
- category: TEXT (FK to faq_categories.name)
- tags: TEXT[]
- action_link_label: TEXT (optional)
- action_link_href: TEXT (optional)
- display_order: INTEGER
- is_active: BOOLEAN
```

## Security

### RLS Policies
1. **Public Read**: All users can read active FAQs
2. **Admin Full Access**: Only Faces admins can create/edit/delete

### Access Control
- Only users with `tenant.type = 'Faces'` and `role IN ('Admin', 'Owner')` can manage FAQs
- All authenticated and anonymous users can view active FAQs

## Seed Data

### Default Categories
1. Getting Started
2. Projects
3. Surveys
4. Documents
5. Users & Permissions
6. Technical

### Sample FAQs
- How do I create a new project?
- What documents are required for a survey?
- How do I invite a surveyor?
- What file formats are supported for uploads?
- How do I add users to my organization?

## Next Steps

### Phase 1: Admin Management ✅
- [x] Database schema
- [x] Admin UI component
- [x] CRUD operations
- [x] RLS policies

### Phase 2: Public FAQ Page (Future)
- [ ] Create `/help` or `/faq` public page
- [ ] Category filtering UI
- [ ] Search functionality
- [ ] Action button rendering

### Phase 3: Integration (Future)
- [ ] Add FAQ link to main navigation
- [ ] Context-sensitive FAQ suggestions
- [ ] In-app help tooltips
- [ ] Search integration

## Maintenance

### Adding New Categories
```sql
INSERT INTO faq_categories (name, icon, display_order)
VALUES ('New Category', 'IconName', 10);
```

### Bulk Import FAQs
Use the admin UI or SQL:
```sql
INSERT INTO faq_items (question, answer, category, tags, display_order)
VALUES 
  ('Question 1', 'Answer 1', 'Getting Started', ARRAY['tag1', 'tag2'], 0),
  ('Question 2', 'Answer 2', 'Projects', ARRAY['tag3'], 1);
```

## Troubleshooting

### TypeScript Errors
**Issue**: `faq_items` not assignable to table types
**Solution**: Run type regeneration after migration

### Permission Denied
**Issue**: Users can't create FAQs
**Solution**: Verify user is Faces admin with correct role

### FAQs Not Showing
**Issue**: FAQs created but not visible
**Solution**: Check `is_active = true` on both category and item

## Status
- ✅ Database migration created
- ✅ Admin component ready
- ✅ Type assertions added (temporary)
- ⏳ Awaiting migration deployment
- ⏳ Awaiting type regeneration
