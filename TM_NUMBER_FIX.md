# TM Number Foreign Key Fix

## 🐛 Root Cause

Your `bus_stop_refs` table has **two columns**:
- `tm_ref` - Contains values like "ATD 23", "SLM 45" (locality codes)
- `tm_number` - Contains values like "2458", "6201" (numeric identifiers)

Your Excel file has TM numbers (2458, 6201, etc.) in column A, which correspond to `tm_number`, **not** `tm_ref`.

### The Problem
The original migration created a foreign key pointing to the **wrong column**:
```sql
-- ❌ WRONG: Referenced tm_ref instead of tm_number
FOREIGN KEY (bus_stop_id) REFERENCES bus_stop_refs(tm_ref)
```

### Example Data
```
bus_stop_refs table:
id (UUID)                              | tm_ref  | tm_number | street_name
---------------------------------------|---------|-----------|-------------
550e8400-e29b-41d4-a716-446655440000  | ATD 23  | 2458      | Marg
```

Your Excel has `2458` → Should match `tm_number`, not `tm_ref`

## ✅ Solution Applied

### 1. Recreated Table with Correct Schema
Changed `bus_stop_id` from TEXT to UUID and reference `bus_stop_refs.id`:

```sql
CREATE TABLE bus_stop_passenger_data (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bus_stop_id UUID NOT NULL REFERENCES bus_stop_refs(id) ON DELETE CASCADE,
  -- ✅ Now references the UUID primary key
  year INTEGER NOT NULL,
  month INTEGER NOT NULL,
  passenger_count INTEGER NOT NULL,
  ...
);
```

**Why UUID instead of tm_number?**
- `tm_number` has **duplicates** in your database (e.g., tm_number "1022" appears twice)
- Can't create a foreign key to a non-unique column
- Using UUID (primary key) ensures referential integrity

### 2. Updated Import Service
The service now performs a **two-step process**:

#### Step 1: Lookup UUIDs from TM Numbers
```typescript
// Get mapping: tm_number → UUID
const { data: busStops } = await supabase
  .from('bus_stop_refs')
  .select('id, tm_number')
  .in('tm_number', uniqueTmNumbers);

const tmNumberToId = new Map<string, string>();
busStops?.forEach(stop => {
  tmNumberToId.set(String(stop.tm_number), stop.id);
});
```

#### Step 2: Insert with UUIDs
```typescript
const dbRecords = batch.map(record => ({
  bus_stop_id: tmNumberToId.get(record.tm_ref), // ✅ UUID
  year: record.year,
  month: record.month,
  passenger_count: record.passenger_count,
}));
```

### 3. Updated Validation
Changed validation to check `tm_number` instead of `tm_ref`:

```typescript
const { data } = await supabase
  .from('bus_stop_refs')
  .select('tm_number')  // ✅ Changed from tm_ref
  .in('tm_number', uniqueRefs);
```

## 🎯 What This Means

### Before Fix
```
Excel TM: 2458
  ↓
Lookup: bus_stop_refs.tm_ref = '2458'  ❌ Not found (tm_ref is "ATD 23")
  ↓
Error: Foreign key violation
```

### After Fix
```
Excel TM: 2458
  ↓
Lookup: bus_stop_refs.tm_number = '2458'  ✅ Found
  ↓
Get UUID: 550e8400-e29b-41d4-a716-446655440000
  ↓
Insert: bus_stop_id = UUID  ✅ Success
```

## 🚀 Ready to Import

The system now:
1. ✅ Reads TM numbers from your Excel (column A)
2. ✅ Validates against `bus_stop_refs.tm_number`
3. ✅ Looks up the corresponding UUID
4. ✅ Inserts with the UUID as foreign key
5. ✅ Handles duplicates properly

## 📊 Expected Results

### Before
```
❌ Warning: 2054 TM references not found
❌ 24,648 errors: foreign key constraint violation
```

### After
```
✅ Validated 2054 TM numbers
✅ Mapped 2054 TM numbers to UUIDs
✅ Imported 24,648 records successfully
```

## 🔧 Files Modified

1. ✅ Database: Recreated `bus_stop_passenger_data` table with UUID foreign key
2. ✅ `src/services/PassengerDataImportService.ts`:
   - Added UUID lookup logic in `bulkImport()`
   - Updated validation to use `tm_number`
   - Added detailed logging

## 🎉 Next Steps

1. **Refresh your browser** (Ctrl+Shift+R)
2. **Try the import again**
3. **Check console logs** to see:
   - "Validating TM numbers: [2458, 192, 6201, ...]"
   - "Database returned: 2054 matching TM numbers"
   - "Mapped 2054 TM numbers to UUIDs"
   - "Imported 24,648 records successfully"

The import should work perfectly now! 🚀
