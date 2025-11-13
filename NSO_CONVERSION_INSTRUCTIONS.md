# NSO Excel to CSV Conversion Instructions

## 📊 Converting Census 2021 Data

You have: `Preliminary_report_Tables-Census_2021-2.xlsx`

I've created a script to automatically extract locality data and convert it to the required format.

---

## 🚀 Quick Start (3 Steps)

### Step 1: Install Required Package
```bash
npm install xlsx
```

### Step 2: Place Excel File
Make sure `Preliminary_report_Tables-Census_2021-2.xlsx` is in the project root:
```
c:\pure-beginning-place\Preliminary_report_Tables-Census_2021-2.xlsx
```

### Step 3: Run Conversion
```bash
node convert_nso_excel.js
```

---

## 📋 What the Script Does

1. **Reads the Excel file** - Opens all sheets
2. **Finds locality data** - Searches for locality columns
3. **Extracts data** - Gets population, households, etc.
4. **Maps to template** - Converts to required CSV format
5. **Creates CSV** - Outputs `nso_data_converted.csv`

---

## 📤 Output File

**File:** `nso_data_converted.csv`

**Contains:**
- All localities from Census 2021
- Population data
- Household counts
- Data year: 2021
- Ready for upload!

---

## 🔍 What to Expect

The script will:
- ✅ Show all sheet names
- ✅ Display first few rows of each sheet
- ✅ Identify locality columns
- ✅ List all found localities
- ✅ Create the CSV file

**Example output:**
```
Reading Excel file...
Available sheets: ['Table 1', 'Table 2', 'Population by Locality']

Processing sheet: Population by Locality
✓ Found locality column at row 0, col 0
  Columns: ['Locality', 'Population', 'Households']
  Sample localities:
    - Valletta
    - Sliema
    - St. Julian's

FOUND 68 LOCALITIES
✓ CSV file created: nso_data_converted.csv
```

---

## 📝 After Conversion

1. **Review the CSV:**
   - Open `nso_data_converted.csv`
   - Check if data looks correct
   - Fill in any missing fields (optional)

2. **Upload to System:**
   - Go to Settings → Data Management → NSO Statistics
   - Click "Upload CSV"
   - Select `nso_data_converted.csv`
   - Review import results

3. **Verify:**
   - Check statistics dashboard
   - Verify localities imported
   - See confidence scores improve!

---

## 🔧 Troubleshooting

### "Cannot find module 'xlsx'"
```bash
npm install xlsx
```

### "File not found"
Make sure the Excel file is in the project root:
```
c:\pure-beginning-place\Preliminary_report_Tables-Census_2021-2.xlsx
```

### "No localities found"
The script will show you the sheet structure. You can then:
1. Tell me which sheet has the locality data
2. Tell me the column names
3. I'll update the script

---

## 💡 Alternative: Manual Inspection

If you want to see the structure first:

```bash
node convert_nso_excel.js
```

The script will show you:
- All sheet names
- First 5 rows of each sheet
- Column headers

Then you can tell me which sheets to focus on!

---

## 📞 Need Help?

Just run the script and share the output with me. I'll help you:
- Identify the right sheets
- Extract the correct columns
- Map the data properly

---

**Ready to convert? Run: `npm install xlsx && node convert_nso_excel.js`**
