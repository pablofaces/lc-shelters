# 🐛 Executive Secretary - Bus Stops Not Loading

## Issue Summary
**User:** Josianne Cilia Mumford (pabloschonwiesner@gmail.com)  
**Role:** Executive Secretary  
**Problem:** Bus stop dropdown is empty when creating a new application

---

## 🔍 Root Cause Analysis

### What I Found:
1. ✅ User exists in `auth.users` table
2. ❌ User has **ZERO tenant memberships** in `tenant_members` table
3. ❌ `currentTenant` is `null` in the application
4. ❌ `useBusStops()` hook requires `currentTenant` to fetch bus stops
5. ❌ No API call is made to fetch bus stops (query is disabled)

### The Chain of Failures:
```
No tenant membership 
  → No currentTenant selected
    → useBusStops() disabled (enabled: !!currentTenant && !!user)
      → No API call to fetch bus stops
        → Empty dropdown
```

---

## 📊 Technical Details

### Network Request Evidence:
```
GET /tenant_members?user_id=eq.b6a3e913-13b9-476d-8664-73d73c681d57
Response: []  ← EMPTY!
```

### Code Flow:
```typescript
// src/hooks/useBusStops.ts
export function useBusStops() {
  const { currentTenant } = useTenant()
  const { user } = useAuth()

  return useQuery({
    queryKey: ["bus-stops", currentTenant?.tenant_id],
    queryFn: async () => { ... },
    enabled: !!currentTenant && !!user,  // ← DISABLED because currentTenant is null
  })
}
```

### Why currentTenant is null:
```typescript
// src/domain/contexts/TenantContext.tsx
const loadUserTenants = async () => {
  const tenantsResult = await AuthService.getUserTenants(user.id);
  // Returns empty array []
  
  setAvailableTenants(userTenants);  // Sets to []
  setCurrentTenant(tenantPool[0] || null);  // Sets to null (no tenants)
}
```

---

## ✅ Solution

### Step 1: Add User to a Tenant
Run the SQL script: **`FIX_EXECUTIVE_SECRETARY_TENANT.sql`**

This script will:
1. Find "Attard Local Council" (or first available Local Council)
2. Add user as "Executive Secretary" role
3. Verify the membership was created
4. Show bus stop count for that locality

### Step 2: User Refreshes Browser
After running the SQL:
1. User logs out and logs back in (OR)
2. User refreshes the page (Ctrl+R)
3. `TenantContext` will reload
4. `currentTenant` will be set
5. `useBusStops()` will be enabled
6. Bus stops will load

---

## 🎯 How to Apply the Fix

### Option 1: Supabase Dashboard (Recommended)
1. Open **Supabase Dashboard** → SQL Editor
2. Copy contents of **`FIX_EXECUTIVE_SECRETARY_TENANT.sql`**
3. Paste and click **Run**
4. Check verification queries at the bottom
5. Tell user to refresh browser

### Option 2: Manual Insert
```sql
-- Quick fix - replace tenant_id with actual Attard LC ID
INSERT INTO tenant_members (tenant_id, user_id, role, active)
VALUES (
  'YOUR_ATTARD_TENANT_ID_HERE',
  'b6a3e913-13b9-476d-8664-73d73c681d57',
  'Executive Secretary',
  true
);
```

---

## 🔍 Why This Happened

### Possible Causes:
1. **User created manually** - Added to `auth.users` but not `tenant_members`
2. **Incomplete registration** - Registration process didn't create tenant membership
3. **Data migration issue** - User existed before tenant system was implemented
4. **Deleted membership** - Membership was removed accidentally

### Prevention:
- Always create tenant membership when creating users
- Use the bulk user import system (when implemented)
- Add database constraint to ensure users have at least one tenant
- Add UI warning when user has no tenants

---

## 📋 Verification Checklist

After applying the fix:

- [ ] Run SQL script in Supabase
- [ ] Verify user has tenant membership (check verification query)
- [ ] Verify tenant has a locality assigned
- [ ] Verify bus stops exist for that locality
- [ ] User refreshes browser
- [ ] User sees tenant name in header
- [ ] Bus stop dropdown loads
- [ ] User can select a bus stop
- [ ] User can create application

---

## 🎓 Related Code Files

### Files Involved:
- `src/hooks/useBusStops.ts` - Bus stop loading hook
- `src/domain/contexts/TenantContext.tsx` - Tenant selection logic
- `src/pages/app/ProjectNew.tsx` - New application page
- `src/infra/repositories/BusStopRepository.ts` - Bus stop filtering by locality

### Database Tables:
- `auth.users` - User authentication
- `tenant_members` - User-tenant relationships
- `tenants` - Council/organization data
- `localities` - Geographic areas
- `bus_stop_refs` - Bus stop master data

---

## 🚀 Expected Results

### Before Fix:
```
❌ No tenant selected
❌ Bus stop dropdown: "Select a bus stop..." (empty)
❌ Message: "No bus stops available for your tenant"
```

### After Fix:
```
✅ Tenant: "Attard Local Council" (or assigned council)
✅ Bus stop dropdown: Shows all bus stops in Attard locality
✅ User can select bus stop and create application
```

---

## 💡 Long-Term Improvements

### 1. Add Database Constraint
```sql
-- Ensure every user has at least one tenant membership
-- (Implement as a check or trigger)
```

### 2. Add UI Warning
```typescript
// In TenantContext or Dashboard
if (availableTenants.length === 0) {
  toast.error("No tenant assigned. Contact administrator.");
}
```

### 3. Improve Registration Flow
- Automatically create tenant membership during user registration
- Require tenant selection during signup
- Send admin notification when user has no tenant

### 4. Bulk User Import
- Implement the planned bulk user import system
- Automatically creates tenant memberships
- Validates data before import

---

## 📞 Support

If the fix doesn't work:
1. Check Supabase logs for errors
2. Verify user ID is correct
3. Verify tenant exists and is active
4. Check RLS policies on `tenant_members` table
5. Clear browser cache and localStorage

---

**Status:** 🟡 Issue Identified - Fix Ready  
**File:** `FIX_EXECUTIVE_SECRETARY_TENANT.sql`  
**Estimated Time:** 2 minutes to apply fix
