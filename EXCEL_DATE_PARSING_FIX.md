# Excel Date Parsing Fix

## 🐛 Problem

When importing passenger data, you received these errors:
1. **"No valid month/year columns found in header"** - Even though headers were "Oct-22", "Nov-22", etc.
2. **"2054 TM references not found in database"** - Even though TM 2458 exists in the database

## 🔍 Root Causes

### Issue 1: Excel Date Auto-Conversion
Excel automatically converts text like "Oct-22" into **Date objects** or **serial numbers**.

**What you see in Excel:** `Oct-22`  
**What JavaScript receives:** `Date object` or `44927` (Excel serial number)

Our parser was only looking for **strings** like "Oct-22", so it couldn't parse the Date objects.

### Issue 2: TM Reference Type Mismatch
Excel stores numbers like `2458` as **numeric values**, but our validation was comparing them as strings.

**Excel value:** `2458` (number)  
**Database value:** `"2458"` (text)  
**Comparison:** `2458 !== "2458"` ❌

## ✅ Fixes Applied

### Fix 1: Handle Excel Date Objects
Added support for Excel date formats in `parseMonthYear()`:

```typescript
// Check if it's an Excel date object (JavaScript Date)
if (header instanceof Date) {
  const year = header.getFullYear();
  const month = header.getMonth() + 1;
  return { year, month };
}

// Check if it's a number (Excel serial date)
if (typeof header === 'number') {
  const excelEpoch = new Date(1899, 11, 30);
  const date = new Date(excelEpoch.getTime() + header * 86400000);
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  return { year, month };
}
```

Now the parser handles:
- ✅ Text strings: "Oct-22", "October 2022"
- ✅ Date objects: `new Date(2022, 9, 1)`
- ✅ Excel serial numbers: `44927`

### Fix 2: Ensure TM References Are Strings
Updated `validateTMReferences()` to convert all values to strings:

```typescript
// Ensure all refs are strings and remove duplicates
const uniqueRefs = [...new Set(tmRefs.map(ref => String(ref).trim()))];
```

Now handles:
- ✅ Numeric values: `2458` → `"2458"`
- ✅ String values: `"2458"` → `"2458"`
- ✅ Mixed types: All converted to strings

### Fix 3: Added Debug Logging
Added console logging to help diagnose issues:

```typescript
console.log('Parsing header row:', headerRow);
console.log('Header row types:', headerRow.map(h => typeof h));
console.log('Validating TM references:', uniqueRefs.slice(0, 10));
console.log('Database returned:', data?.length, 'matching TM refs');
```

## 🧪 Testing

After these fixes, try importing again. You should see in the browser console:

```
Parsing header row: [Date, Date, Date, ...]
Header row types: ["object", "object", "object", ...]
Column 1: value="Sat Oct 01 2022...", type="object"
  ✓ Parsed as: 2022-10
Column 2: value="Tue Nov 01 2022...", type="object"
  ✓ Parsed as: 2022-11
...
Found 12 month columns: 2022-10, 2022-11, ...
Validating TM references: ["2458", "192", "6201", ...]
Database returned: 2054 matching TM refs
```

## 📊 What to Expect

### Before Fix
```
❌ No valid month/year columns found in header
❌ 2054 TM references not found in database
```

### After Fix
```
✓ Detected 12 months: Oct 2022 • Nov 2022 • Dec 2022 • ...
✓ Validated 2054 TM references
✓ Import successful: 24,648 records imported
```

## 🎯 Files Modified

1. ✅ `src/services/PassengerDataImportService.ts`
   - Added Excel Date object handling
   - Added Excel serial number conversion
   - Added TM reference string conversion
   - Added debug logging

## 🚀 Next Steps

1. **Refresh your browser** to load the updated code
2. **Try the import again** with your Excel file
3. **Check the browser console** (F12) to see the debug logs
4. **Report any remaining issues** with the console output

The system should now correctly:
- ✅ Parse "Oct-22" headers (even when Excel converts them to dates)
- ✅ Validate TM references (even when Excel stores them as numbers)
- ✅ Import all 2054 bus stops successfully
