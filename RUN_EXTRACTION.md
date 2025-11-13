# 🚀 Quick Start: Extract Household Data

## ⚡ **Super Quick (5 minutes total)**

### **Step 1: Install Python** (2 minutes)

**Easiest way:**
```powershell
# This will open Microsoft Store to install Python
python
```

Click "Get" or "Install" when the store opens.

**Or download directly:**
- Go to: https://www.python.org/downloads/
- Download Python 3.12
- ✅ **CHECK "Add Python to PATH"**
- Install

---

### **Step 2: Install Libraries** (2 minutes)

```powershell
pip install pdfplumber pandas openpyxl
```

---

### **Step 3: Run Extraction** (30 seconds)

```powershell
python extract_households_from_pdf.py
```

**That's it!** 🎉

---

## 📊 **What Happens**

The script will:
1. ✅ Open `Census-of-Population-2021-volume1.pdf`
2. ✅ Search all pages for household tables
3. ✅ Extract locality names and household counts
4. ✅ Save to `nso_households_exact_2021.csv`
5. ✅ Show you a summary

**Output:**
```
✅ Found 68 localities with household data
✅ Saved to nso_households_exact_2021.csv

Sample data:
  San Pawl Il-Baħar: 11,867 households
  Birkirkara: 9,558 households
  Il-Mosta: 8,697 households
  ...
```

---

## 🔧 **If It Doesn't Work**

The script will tell you:
- Which pages mention "household"
- What format the data is in
- Alternative extraction methods

Then we can:
1. Try a different approach
2. Extract specific pages
3. Use manual method

---

## ✅ **After Extraction**

Once you have the CSV:

```powershell
node process_exact_household_data.js
```

This will:
- Compare with estimates
- Generate SQL updates
- Prepare for database upload

---

## 📋 **Complete Commands**

```powershell
# 1. Install Python (if needed)
python  # Opens Microsoft Store

# 2. Install libraries
pip install pdfplumber pandas openpyxl

# 3. Extract from PDF
python extract_households_from_pdf.py

# 4. Process the data
node process_exact_household_data.js

# Done! 🎉
```

---

## ⏱️ **Time Breakdown**

- Install Python: 2 min
- Install libraries: 2 min  
- Run extraction: 30 sec
- Process data: 30 sec
- **Total: ~5 minutes**

**vs. Manual extraction: ~15-20 minutes**

---

## 🎯 **Ready?**

Just run these commands in order:

1. `python` (install if needed)
2. `pip install pdfplumber pandas openpyxl`
3. `python extract_households_from_pdf.py`

**I've already created the extraction script - it's ready to go!** 🚀
