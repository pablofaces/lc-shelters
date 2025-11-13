# 🐍 Install Python & Extract Household Data Automatically

## ⚡ **Quick Install (2 minutes)**

### **Option 1: Microsoft Store (Easiest)**
1. Press `Windows + S`
2. Search for "Python"
3. Click "Python 3.12" (or latest version)
4. Click "Get" or "Install"
5. Wait 2 minutes

### **Option 2: Command Line**
```powershell
# Windows will prompt to install from Microsoft Store
python
```

### **Option 3: Direct Download**
1. Go to: https://www.python.org/downloads/
2. Download "Python 3.12.x" for Windows
3. Run installer
4. ✅ **CHECK "Add Python to PATH"** (important!)
5. Click "Install Now"

---

## ✅ **Verify Installation**

```powershell
python --version
# Should show: Python 3.12.x

pip --version
# Should show: pip 24.x.x
```

---

## 📦 **Install Required Libraries**

Once Python is installed:

```powershell
pip install PyPDF2 pdfplumber pandas openpyxl
```

**What these do:**
- `PyPDF2` - Read PDF files
- `pdfplumber` - Extract tables from PDFs
- `pandas` - Process data
- `openpyxl` - Work with Excel files

**Time:** 1-2 minutes

---

## 🚀 **Then I'll Create the Extraction Script**

Once Python is installed, I'll create:
- `extract_households_from_pdf.py` - Automatic extraction
- Reads `Census-of-Population-2021-volume1.pdf`
- Finds household tables
- Extracts data automatically
- Saves to CSV

**You just run:**
```powershell
python extract_households_from_pdf.py
```

**Output:**
- `nso_households_exact_2021.csv` - Ready to use!

---

## ⏱️ **Total Time**

- Install Python: 2 minutes
- Install libraries: 2 minutes
- Run extraction script: 30 seconds
- **Total: ~5 minutes**

---

## 🎯 **Ready to Start?**

**Step 1:** Install Python (choose one method above)  
**Step 2:** Tell me when it's installed  
**Step 3:** I'll create the extraction script  
**Step 4:** You run it and we're done!  

**Much faster than manual extraction!** 🚀
