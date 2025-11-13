#!/usr/bin/env python3
"""
Extract text from Transport Malta timetable PDF
"""

import sys

try:
    import PyPDF2
except ImportError:
    print("Installing PyPDF2...")
    import subprocess
    subprocess.check_call([sys.executable, "-m", "pip", "install", "PyPDF2"])
    import PyPDF2

def extract_pdf_text(pdf_path):
    print(f"📄 Reading PDF: {pdf_path}\n")
    
    try:
        with open(pdf_path, 'rb') as file:
            pdf_reader = PyPDF2.PdfReader(file)
            
            print(f"✅ PDF opened successfully!")
            print(f"📊 Total pages: {len(pdf_reader.pages)}\n")
            
            # Extract text from first 3 pages to see structure
            print("=" * 80)
            print("FIRST 3 PAGES CONTENT:")
            print("=" * 80)
            
            for i in range(min(3, len(pdf_reader.pages))):
                print(f"\n--- PAGE {i+1} ---\n")
                page = pdf_reader.pages[i]
                text = page.extract_text()
                print(text[:2000])  # First 2000 chars of each page
                print("\n" + "-" * 80)
            
            # Extract all text and save to file
            print("\n💾 Extracting all text...")
            all_text = ""
            for page in pdf_reader.pages:
                all_text += page.extract_text() + "\n\n"
            
            output_file = "c:\\pure-beginning-place\\timetable_2025_11_extracted.txt"
            with open(output_file, 'w', encoding='utf-8') as f:
                f.write(all_text)
            
            print(f"✅ Saved to: {output_file}")
            print(f"📏 Total characters: {len(all_text)}")
            
            # Quick analysis
            print("\n" + "=" * 80)
            print("QUICK ANALYSIS:")
            print("=" * 80)
            
            # Count route numbers
            import re
            routes = set(re.findall(r'\b(?:Route\s+)?(\d+[A-Z]?|X\d+|TD\d+|N\d+)\b', all_text, re.IGNORECASE))
            print(f"📍 Found {len(routes)} unique route numbers")
            print(f"   Sample: {', '.join(sorted(list(routes))[:20])}")
            
            # Count times
            times = re.findall(r'\b([0-2]\d:[0-5]\d)\b', all_text)
            print(f"\n⏰ Found {len(times)} time entries")
            print(f"   Sample: {', '.join(times[:15])}")
            
            # Look for stop patterns
            stop_patterns = re.findall(r'(\w+(?:\s+\w+)*)\s+-\s+(\d{3,4})', all_text)
            print(f"\n🚏 Found {len(stop_patterns)} potential stop entries (Name - ID pattern)")
            if stop_patterns:
                print(f"   Sample: {stop_patterns[:5]}")
            
            print("\n✅ COMPLETE! Check the extracted text file for full content.")
            
    except Exception as e:
        print(f"❌ Error: {e}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    pdf_path = "c:\\pure-beginning-place\\timetable_2025_11.pdf"
    extract_pdf_text(pdf_path)
