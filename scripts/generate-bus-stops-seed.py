#!/usr/bin/env python3
"""
Generate SQL seed migration for bus_stop_refs from CSV data
"""

import csv
import re

def parse_coordinates(coord_str):
    """Parse GPS coordinates from string like '35.89151248092983, 14.44818298123282'"""
    if not coord_str or coord_str == 'X':
        return None, None
    
    # Remove any whitespace and split by comma
    parts = coord_str.strip().replace(' ', '').split(',')
    if len(parts) != 2:
        return None, None
    
    try:
        lat = float(parts[0])
        lng = float(parts[1])
        return lat, lng
    except ValueError:
        return None, None

def escape_sql_string(s):
    """Escape single quotes for SQL"""
    if not s:
        return ''
    return s.replace("'", "''")

def generate_sql():
    """Generate SQL INSERT statements from CSV"""
    
    sql_lines = []
    sql_lines.append("-- Seed bus_stop_refs with real Malta bus stop data")
    sql_lines.append("-- Generated from bus_stops.csv")
    sql_lines.append("")
    sql_lines.append("-- Clear existing test data")
    sql_lines.append("DELETE FROM bus_stop_refs WHERE tm_ref LIKE 'VLT-%' OR tm_ref LIKE 'SLM-%' OR tm_ref LIKE 'MST-%' OR tm_ref LIKE 'BKR-%' OR tm_ref LIKE 'STJ-%';")
    sql_lines.append("")
    sql_lines.append("-- Insert real bus stops")
    sql_lines.append("INSERT INTO bus_stop_refs (tm_ref, street_name, locality, lat, lng, active, tenant_id, notes)")
    sql_lines.append("SELECT")
    sql_lines.append("  data.tm_ref,")
    sql_lines.append("  data.street_name,")
    sql_lines.append("  l.name as locality,")
    sql_lines.append("  data.lat,")
    sql_lines.append("  data.lng,")
    sql_lines.append("  data.active,")
    sql_lines.append("  t.id as tenant_id,")
    sql_lines.append("  data.notes")
    sql_lines.append("FROM (VALUES")
    
    values = []
    
    with open('c:/pure-beginning-place/test-data/bus_stops.csv', 'r', encoding='utf-8') as f:
        reader = csv.DictReader(f)
        
        for row in reader:
            # Extract data
            tm_ref = row['Ref N° (Bus Shelter)'].strip()
            bus_stop_name = row['Bus Stop Name'].strip()
            tm_number = row['TM N° (Bus Stop)'].strip()
            coords = row['GPS Coordinates'].strip()
            locality_code = row['locality_code'].strip()
            street = row.get('Street', '').strip()
            active_status = row['Active'].strip()
            
            # Skip if no locality code
            if not locality_code:
                continue
            
            # Parse coordinates
            lat, lng = parse_coordinates(coords)
            if lat is None or lng is None:
                continue  # Skip entries without valid coordinates
            
            # Determine if active
            is_active = 'true' if active_status == 'Shelter Active' else 'false'
            
            # Build street name (use Street column or bus stop name)
            street_name = street if street else bus_stop_name
            
            # Build notes
            notes_parts = []
            if tm_number:
                notes_parts.append(f"TM #{tm_number}")
            if bus_stop_name:
                notes_parts.append(bus_stop_name)
            notes = ' - '.join(notes_parts) if notes_parts else None
            
            # Create SQL value tuple
            value = f"  ('{escape_sql_string(tm_ref)}', '{escape_sql_string(street_name)}', '{locality_code}', {lat}, {lng}, {is_active}, {f\"'{escape_sql_string(notes)}'\" if notes else 'NULL'})"
            values.append(value)
    
    # Join all values
    sql_lines.append(',\n'.join(values))
    sql_lines.append(") AS data(tm_ref, street_name, locality_code, lat, lng, active, notes)")
    sql_lines.append("JOIN localities l ON l.code = data.locality_code")
    sql_lines.append("JOIN tenants t ON t.locality_id = l.id")
    sql_lines.append("ON CONFLICT (tm_ref) DO UPDATE SET")
    sql_lines.append("  street_name = EXCLUDED.street_name,")
    sql_lines.append("  locality = EXCLUDED.locality,")
    sql_lines.append("  lat = EXCLUDED.lat,")
    sql_lines.append("  lng = EXCLUDED.lng,")
    sql_lines.append("  active = EXCLUDED.active,")
    sql_lines.append("  tenant_id = EXCLUDED.tenant_id,")
    sql_lines.append("  notes = EXCLUDED.notes,")
    sql_lines.append("  updated_at = NOW();")
    sql_lines.append("")
    sql_lines.append(f"-- Total bus stops inserted: {len(values)}")
    
    return '\n'.join(sql_lines)

if __name__ == '__main__':
    sql = generate_sql()
    
    # Write to migration file
    with open('c:/pure-beginning-place/supabase/migrations/20251103100002_seed_bus_stops_real_data.sql', 'w', encoding='utf-8') as f:
        f.write(sql)
    
    print("✅ Generated migration file: 20251103100002_seed_bus_stops_real_data.sql")
    print(f"   Total bus stops with valid coordinates processed")
