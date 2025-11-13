"""
Extract Household Data by parsing text directly
The PDF has the data but not in extractable tables
"""

import pdfplumber
import pandas as pd
import re

print("Extracting Household Data - Text Parsing\n")

pdf_file = "Census-of-Population-2021-volume1.pdf"

# We need to find pages with household data by locality
# Let's search more pages
search_pages = range(1, 176)  # All pages

try:
    pdf = pdfplumber.open(pdf_file)
    print(f"PDF loaded: {len(pdf.pages)} pages\n")
    
    print("Searching for 'household' tables...\n")
    
    household_pages = []
    
    for page_num in search_pages:
        page = pdf.pages[page_num - 1]
        text = page.extract_text()
        
        if text:
            text_lower = text.lower()
            # Look for household-related tables
            if ('household' in text_lower and 'locality' in text_lower) or \
               ('dwelling' in text_lower and 'locality' in text_lower):
                household_pages.append(page_num)
                print(f"Page {page_num}: Found household/dwelling + locality")
    
    print(f"\nFound {len(household_pages)} relevant pages\n")
    
    # Now extract from these pages
    all_data = []
    
    for page_num in household_pages[:10]:  # Check first 10 relevant pages
        print(f"\nAnalyzing Page {page_num}...")
        page = pdf.pages[page_num - 1]
        text = page.extract_text()
        
        # Show snippet
        lines = text.split('\n')
        print(f"  Lines: {len(lines)}")
        
        # Look for lines with locality names and numbers
        for line in lines:
            # Skip headers
            if 'TABLE' in line or 'District' in line or 'MALTA' in line:
                continue
            
            # Look for lines with locality-like names
            # Maltese localities often start with specific patterns
            prefixes = ['Hal ', 'Il-', 'Iz-', 'Ir-', 'In-', 'Ix-', 'Is-', 'L-', "Ta'", 'San ', 'Santa ', 'Gh']
            if any(prefix in line for prefix in prefixes):
                # Try to extract numbers from this line
                numbers = re.findall(r'\b\d{1,3}(?:,\d{3})*\b', line)
                
                if numbers:
                    # Get locality name (usually first part before numbers)
                    parts = re.split(r'\d', line, 1)
                    if parts:
                        locality = parts[0].strip()
                        
                        # Try to parse first number as households
                        try:
                            households = int(numbers[0].replace(',', ''))
                            if 100 < households < 50000:
                                all_data.append({
                                    'locality': locality,
                                    'households': households,
                                    'page': page_num
                                })
                                print(f"    {locality}: {households:,}")
                        except:
                            pass
    
    pdf.close()
    
    if all_data:
        print(f"\n\nExtracted {len(all_data)} entries")
        
        # Remove duplicates
        seen = {}
        for item in all_data:
            loc = item['locality']
            if loc not in seen:
                seen[loc] = item
        
        unique_data = list(seen.values())
        print(f"Unique localities: {len(unique_data)}\n")
        
        # Save
        df = pd.DataFrame(unique_data)
        df = df[['locality', 'households']].sort_values('households', ascending=False)
        
        df.to_csv('nso_households_extracted.csv', index=False)
        print(f"Saved to nso_households_extracted.csv\n")
        
        print("Top 15:")
        for i, row in df.head(15).iterrows():
            print(f"  {row['locality']}: {row['households']:,}")
        
        print(f"\nTotal: {df['households'].sum():,} households")
        print(f"Localities: {len(df)}")
        
        if len(df) < 60:
            print(f"\nWarning: Only found {len(df)} localities (expected ~68)")
            print("May need manual review of extraction")
    
    else:
        print("\nCould not extract automatically")
        print("\nPages with household data:", household_pages)
        print("\nRecommendation: Check these pages manually")

except Exception as e:
    print(f"Error: {e}")
    import traceback
    traceback.print_exc()
