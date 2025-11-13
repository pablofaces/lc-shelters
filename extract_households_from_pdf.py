"""
Extract Household Data from Census PDF
Automatically finds and extracts household tables
"""

import pdfplumber
import pandas as pd
import json
import re

print("🏠 Extracting Household Data from Census PDF\n")

pdf_file = "Census-of-Population-2021-volume1.pdf"

try:
    print(f"📖 Opening {pdf_file}...")
    pdf = pdfplumber.open(pdf_file)
    print(f"✅ PDF loaded: {len(pdf.pages)} pages\n")
    
    print("🔍 Searching for household tables...\n")
    
    household_data = []
    found_table = False
    
    # Search through pages for household-related tables
    for page_num, page in enumerate(pdf.pages, 1):
        text = page.extract_text()
        
        # Look for household-related keywords
        if text and ('household' in text.lower() or 'dwelling' in text.lower()):
            print(f"📄 Page {page_num}: Found household-related content")
            
            # Try to extract tables
            tables = page.extract_tables()
            
            if tables:
                for table_num, table in enumerate(tables, 1):
                    # Check if this table has locality data
                    if table and len(table) > 2:
                        # Look for header row
                        header = table[0] if table[0] else table[1]
                        
                        # Check if this looks like a locality table
                        header_text = ' '.join([str(cell).lower() for cell in header if cell])
                        
                        if 'locality' in header_text or 'local' in header_text:
                            print(f"   ✅ Table {table_num}: Looks like locality data")
                            print(f"   Header: {header[:5]}")
                            
                            # Try to parse the table
                            for row in table[1:]:  # Skip header
                                if row and len(row) > 1:
                                    locality = str(row[0]).strip()
                                    
                                    # Skip empty rows or non-locality rows
                                    if not locality or locality.lower() in ['', 'total', 'malta', 'gozo']:
                                        continue
                                    
                                    # Try to find household count (usually second or third column)
                                    households = None
                                    for cell in row[1:4]:
                                        if cell:
                                            # Try to parse as number
                                            try:
                                                num = str(cell).replace(',', '').replace(' ', '')
                                                households = int(num)
                                                if households > 100 and households < 50000:  # Reasonable range
                                                    break
                                            except:
                                                continue
                                    
                                    if households:
                                        household_data.append({
                                            'locality': locality,
                                            'households': households,
                                            'page': page_num
                                        })
                                        found_table = True
    
    pdf.close()
    
    if household_data:
        print(f"\n✅ Found {len(household_data)} localities with household data\n")
        
        # Remove duplicates (keep first occurrence)
        seen = set()
        unique_data = []
        for item in household_data:
            if item['locality'] not in seen:
                seen.add(item['locality'])
                unique_data.append(item)
        
        print(f"📊 Unique localities: {len(unique_data)}\n")
        
        # Show sample
        print("Sample data:")
        for item in unique_data[:10]:
            print(f"  {item['locality']}: {item['households']:,} households (page {item['page']})")
        
        # Save to CSV
        df = pd.DataFrame(unique_data)
        df = df[['locality', 'households']]  # Keep only needed columns
        df = df.sort_values('households', ascending=False)
        
        csv_file = 'nso_households_exact_2021.csv'
        df.to_csv(csv_file, index=False)
        print(f"\n✅ Saved to {csv_file}")
        
        # Save to JSON as well
        json_file = 'nso_households_exact_2021.json'
        df.to_json(json_file, orient='records', indent=2)
        print(f"✅ Saved to {json_file}")
        
        # Statistics
        print(f"\n📊 Statistics:")
        print(f"   Total localities: {len(df)}")
        print(f"   Total households: {df['households'].sum():,}")
        print(f"   Largest: {df.iloc[0]['locality']} ({df.iloc[0]['households']:,})")
        print(f"   Smallest: {df.iloc[-1]['locality']} ({df.iloc[-1]['households']:,})")
        
        print("\n✅ Extraction complete!")
        print("\nNext step: Run 'node process_exact_household_data.js'")
        
    else:
        print("\n⚠️  No household data found automatically")
        print("\nThe PDF might have:")
        print("  - Scanned images (not text)")
        print("  - Complex table formatting")
        print("  - Data in unexpected format")
        print("\nTrying alternative method...\n")
        
        # Alternative: Show pages with 'household' keyword
        print("Pages mentioning 'household':")
        for page_num, page in enumerate(pdf.pages, 1):
            text = page.extract_text()
            if text and 'household' in text.lower():
                print(f"  Page {page_num}")
        
        print("\nPlease check these pages manually or provide page numbers")

except FileNotFoundError:
    print(f"❌ Error: {pdf_file} not found")
    print("\nPlease ensure the Census PDF is in the current directory")
    
except Exception as e:
    print(f"❌ Error: {e}")
    print("\nIf automatic extraction fails, we can:")
    print("  1. Try different PDF library")
    print("  2. Extract specific pages")
    print("  3. Use manual extraction guide")
