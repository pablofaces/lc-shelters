# Setting Up Supabase Vault Secrets

**Security Best Practice:** API keys should be stored in Supabase Vault, not in database tables.

---

## 🔐 **Required Secrets**

### **1. TomTom API Key**
- **Secret Name:** `TOMTOM_API_KEY`
- **Value:** Your TomTom API key
- **Used For:** Traffic data enrichment

---

## 📋 **How to Add Secrets to Supabase Vault**

### **Method 1: Supabase Dashboard (Recommended)**

1. Go to: https://supabase.com/dashboard/project/dmejdxjbvzltxwrafdub
2. Click **Settings** → **Vault**
3. Click **New Secret**
4. Enter:
   - **Name:** `TOMTOM_API_KEY`
   - **Value:** `your-tomtom-api-key-here`
5. Click **Save**

### **Method 2: SQL (Alternative)**

```sql
-- Add TomTom API key to Vault
SELECT vault.create_secret(
  'your-actual-tomtom-api-key-here',
  'TOMTOM_API_KEY',
  'TomTom API key for traffic data'
);
```

---

## 🔧 **How to Use Secrets in Code**

### **In Edge Functions (Deno)**

```typescript
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
);

// Get secret from Vault
const { data: secrets } = await supabase.rpc('get_secret', {
  secret_name: 'TOMTOM_API_KEY'
});

const tomtomApiKey = secrets;

// Use in API call
const response = await fetch(
  `https://api.tomtom.com/traffic/...?key=${tomtomApiKey}`
);
```

### **In Next.js API Routes**

```typescript
import { createClient } from '@supabase/supabase-js';

export default async function handler(req, res) {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  // Get secret from Vault
  const { data: secret } = await supabase.rpc('get_secret', {
    secret_name: 'TOMTOM_API_KEY'
  });

  // Use secret
  const apiKey = secret;
}
```

### **In Repository/Service Classes**

```typescript
// src/lib/osm/enrichment-client.ts
export class OSMEnrichmentClient {
  private async getApiKey(integrationName: string): Promise<string | null> {
    const supabase = createClient(url, serviceRoleKey);
    
    // Get vault reference from api_integrations
    const { data: integration } = await supabase
      .from('api_integrations')
      .select('secret_vault_name')
      .eq('integration_name', integrationName)
      .single();

    if (!integration?.secret_vault_name) {
      return null; // No key needed (e.g., OpenStreetMap)
    }

    // Fetch actual key from Vault
    const { data: secret } = await supabase.rpc('get_secret', {
      secret_name: integration.secret_vault_name
    });

    return secret;
  }

  async enrichSite(siteId: string) {
    // Get TomTom key from Vault
    const tomtomKey = await this.getApiKey('tomtom');
    
    // Use in API call
    const response = await fetch(`${baseUrl}?key=${tomtomKey}`);
  }
}
```

---

## 🔍 **Verify Secrets Are Set**

```sql
-- List all secrets (names only, not values)
SELECT name, description, created_at
FROM vault.secrets
ORDER BY name;
```

**Expected:**
```
name              | description                    | created_at
------------------|--------------------------------|------------------
TOMTOM_API_KEY    | TomTom API key for traffic... | 2025-10-31 ...
```

---

## 📊 **Updated api_integrations Table**

The table now stores **references** to secrets, not the actual secrets:

```sql
SELECT 
  integration_name,
  secret_vault_name,
  base_url,
  status
FROM api_integrations;
```

**Result:**
```
integration_name | secret_vault_name | base_url                          | status
-----------------|-------------------|-----------------------------------|--------
openstreetmap    | NULL              | https://overpass-api.de/...       | active
tomtom           | TOMTOM_API_KEY    | https://api.tomtom.com/...        | active
```

---

## 🛡️ **Security Benefits**

✅ **Secrets never stored in database tables**  
✅ **Secrets encrypted at rest in Vault**  
✅ **Access controlled via RLS policies**  
✅ **Audit trail of secret access**  
✅ **Easy rotation without code changes**  
✅ **No secrets in version control**

---

## 🚀 **Next Steps**

1. **Add TomTom API key to Vault** (via Dashboard or SQL)
2. **Verify secret is accessible** (run verification query)
3. **Update enrichment service** to fetch keys from Vault
4. **Test API calls** with Vault-retrieved keys

---

## ⚠️ **Important Notes**

- **Service Role Key Required:** Only service role key can access Vault secrets
- **Never expose secrets:** Don't return secrets to client-side code
- **Use in Edge Functions:** Vault access works best in Edge Functions or API routes
- **OpenStreetMap:** No key needed (public API), so `secret_vault_name` is NULL

---

**Status:** ✅ Schema updated to use Vault references  
**Action Required:** Add `TOMTOM_API_KEY` to Supabase Vault  
**Date:** 2025-10-31
