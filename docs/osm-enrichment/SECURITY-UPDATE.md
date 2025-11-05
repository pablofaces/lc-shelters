# Security Update: API Keys Moved to Supabase Vault

**Date:** 2025-10-31  
**Status:** ✅ Schema Updated  
**Security Level:** 🔒 Enhanced

---

## 🔐 **What Changed**

### **Before (Insecure):**
```sql
CREATE TABLE api_integrations (
  ...
  api_key TEXT,              -- ❌ Secrets stored in database
  api_secret TEXT,           -- ❌ Secrets stored in database
  additional_credentials JSONB, -- ❌ Secrets stored in database
  ...
);
```

### **After (Secure):**
```sql
CREATE TABLE api_integrations (
  ...
  secret_vault_name TEXT,    -- ✅ Reference to Vault secret
  ...
);
```

---

## 📊 **Column Changes**

| Column | Before | After |
|--------|--------|-------|
| `api_key` | Stored actual key | ❌ **REMOVED** |
| `api_secret` | Stored actual secret | ❌ **REMOVED** |
| `additional_credentials` | Stored credentials JSON | ❌ **REMOVED** |
| `secret_vault_name` | N/A | ✅ **ADDED** - Reference to Vault |

---

## 🔄 **Migration Required**

If you already deployed the old schema, run this migration:

```sql
-- Remove insecure columns
ALTER TABLE api_integrations 
  DROP COLUMN IF EXISTS api_key,
  DROP COLUMN IF EXISTS api_secret,
  DROP COLUMN IF EXISTS additional_credentials;

-- Add secure vault reference
ALTER TABLE api_integrations 
  ADD COLUMN IF NOT EXISTS secret_vault_name TEXT;

-- Update existing records
UPDATE api_integrations 
SET secret_vault_name = 'TOMTOM_API_KEY'
WHERE integration_name = 'tomtom';

UPDATE api_integrations 
SET secret_vault_name = NULL
WHERE integration_name = 'openstreetmap';
```

---

## 🛡️ **Security Benefits**

### **1. Secrets Never in Database**
- API keys stored in encrypted Vault
- Database backups don't contain secrets
- No risk of SQL injection exposing keys

### **2. Access Control**
- Only service role can access Vault
- RLS policies protect integration configs
- Audit trail of secret access

### **3. Easy Rotation**
- Update secret in Vault without code changes
- No database migrations needed
- Instant propagation to all services

### **4. Compliance**
- Meets security best practices
- Separates config from secrets
- Encrypted at rest

---

## 📁 **Files Updated**

✅ **DEPLOY-DATABASE.sql** - Schema updated  
✅ **08-deployment-guide.md** - Documentation updated  
✅ **SETUP-SECRETS.md** - New guide created  
✅ **SECURITY-UPDATE.md** - This document

---

## 🚀 **Action Items**

### **For Fresh Deployment:**
1. ✅ Run updated `DEPLOY-DATABASE.sql` (already done)
2. 🔨 Add `TOMTOM_API_KEY` to Supabase Vault
3. 🔨 Update code to fetch secrets from Vault

### **For Existing Deployment:**
1. 🔨 Run migration SQL (above)
2. 🔨 Move existing keys to Vault
3. 🔨 Update code to fetch secrets from Vault

---

## 💻 **Code Example**

### **Fetching Secret from Vault:**

```typescript
// In your enrichment service
async function getTomTomApiKey(): Promise<string> {
  const supabase = createClient(url, serviceRoleKey);
  
  // Get vault reference
  const { data: integration } = await supabase
    .from('api_integrations')
    .select('secret_vault_name')
    .eq('integration_name', 'tomtom')
    .single();
  
  if (!integration?.secret_vault_name) {
    throw new Error('TomTom API key not configured');
  }
  
  // Fetch from Vault
  const { data: secret } = await supabase.rpc('get_secret', {
    secret_name: integration.secret_vault_name
  });
  
  return secret;
}

// Use in API call
const apiKey = await getTomTomApiKey();
const response = await fetch(`${baseUrl}?key=${apiKey}`);
```

---

## ✅ **Verification**

After setup, verify:

```sql
-- Check table structure
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'api_integrations' 
  AND column_name LIKE '%secret%' OR column_name LIKE '%key%';

-- Should show:
-- secret_vault_name | text
-- (no api_key, api_secret, or additional_credentials)

-- Check integrations
SELECT 
  integration_name,
  secret_vault_name,
  status
FROM api_integrations;

-- Should show:
-- openstreetmap | NULL           | active
-- tomtom         | TOMTOM_API_KEY | active
```

---

## 📚 **Related Documentation**

- `SETUP-SECRETS.md` - How to add secrets to Vault
- `DEPLOY-DATABASE.sql` - Updated schema
- `08-deployment-guide.md` - Deployment instructions

---

**Status:** ✅ Security enhanced  
**Next:** Add TomTom API key to Supabase Vault  
**Reference:** See `SETUP-SECRETS.md` for instructions
