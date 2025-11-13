"""
Extract Household Data - Targeted Approach
Focus on pages 133-136 which likely have the data
"""

import pdfplumber
import pandas as pd
import re
import sys

# Fix encoding for Windows console
if sys.platform == 'win32':
    sys.stdout.reconfigure(encoding='utf-8')

print("Extracting Household Data - Targeted Approach\n")

pdf_file = "Census-of-Population-2021-volume1.pdf"

# Pages that mention household
target_pages = [133, 134, 135, 136]

try:
    pdf = pdfplumber.open(pdf_file)
    print(f"✅ PDF loaded\n")
    
    all_data = []
    
    for page_num in target_pages:
        print(f"📄 Analyzing Page {page_num}...")
        page = pdf.pages[page_num - 1]  # 0-indexed
        
        # Extract text
        text = page.extract_text()
        
        # Show first 500 characters to understand structure
        print(f"\nFirst 500 chars of page {page_num}:")
        print("=" * 70)
        print(text[:500] if text else "No text found")
        print("=" * 70)
        
        # Try to extract tables
        tables = page.extract_tables()
        
        if tables:
            print(f"\n✅ Found {len(tables)} table(s) on page {page_num}")
            
            for table_idx, table in enumerate(tables):
                print(f"\nTable {table_idx + 1}:")
                print(f"  Rows: {len(table)}")
                print(f"  Columns: {len(table[0]) if table else 0}")
                
                # Show first few rows
                print("\n  First 5 rows:")
                for i, row in enumerate(table[:5]):
                    print(f"    Row {i}: {row[:5]}")  # First 5 columns
                
                # Try to parse if it looks like locality data
                if len(table) > 10:  # Likely has data
                    print(f"\n  Attempting to parse...")
                    
                    for row_idx, row in enumerate(table):
                        if row and len(row) > 1:
                            # First column might be locality
                            locality = str(row[0]).strip() if row[0] else ""
                            
                            # Skip headers and empty
                            if not locality or len(locality) < 3:
                                continue
                            
                            if any(word in locality.lower() for word in ['locality', 'total', 'table', 'source']):
                                continue
                            
                            # Try to find a number in the row
                            for cell in row[1:]:
                                if cell:
                                    try:
                                        # Clean and parse number
                                        num_str = str(cell).replace(',', '').replace(' ', '').strip()
                                        num = int(num_str)
                                        
                                        # Reasonable household range
                                        if 100 < num < 50000:
                                            all_data.append({
                                                'locality': locality,
                                                'households': num,
                                                'page': page_num,
                                                'table': table_idx + 1
                                            })
                                            print(f"    ✅ {locality}: {num:,}")
                                            break
                                    except:
                                        continue
        else:
            print(f"  No tables found on page {page_num}")
        
        print("\n" + "-" * 70 + "\n")
    
    pdf.close()
    
    if all_data:
        print(f"\n✅ Extracted {len(all_data)} entries\n")
        
        # Remove duplicates
        seen = {}
        for item in all_data:
            loc = item['locality']
            if loc not in seen:
                seen[loc] = item
        
        unique_data = list(seen.values())
        print(f"📊 Unique localities: {len(unique_data)}\n")
        
        # Save
        df = pd.DataFrame(unique_data)
        df = df[['locality', 'households']].sort_values('households', ascending=False)
        
        df.to_csv('nso_households_exact_2021.csv', index=False)
        print(f"✅ Saved to nso_households_exact_2021.csv\n")
        
        # Show top 10
        print("Top 10:")
        for i, row in df.head(10).iterrows():
            print(f"  {row['locality']}: {row['households']:,}")
        
        print(f"\nTotal: {df['households'].sum():,} households")
        
    else:
        print("\n⚠️  Could not extract data automatically")
        print("\nThe PDF likely uses:")
        print("  - Images instead of text")
        print("  - Complex formatting")
        print("  - Merged cells")
        print("\nRecommendation: Manual extraction from pages 133-136")

except Exception as e:
    print(f"❌ Error: {e}")
    import traceback
    traceback.print_exc()
