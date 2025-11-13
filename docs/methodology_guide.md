# Malta Short-Term Rental Capacity Analysis - Methodology Guide

## Objective
Calculate total short-term accommodation bed capacity across all 68 local councils in Malta, including:
- Vacation rentals (Airbnb, Booking.com, other platforms)
- Hotels and collective accommodation

## Data Sources

### 1. Inside Airbnb (Primary Source - Vacation Rentals)
**URL:** https://insideairbnb.com/get-the-data/
**File:** Malta - December 23, 2024 listings.csv

**Key Fields:**
- `neighbourhood` - Locality name (maps to local council)
- `accommodates` - Number of guests/beds
- `id` - Unique listing identifier
- `price` - Nightly rate
- `availability_365` - Days available per year

**What it provides:** Complete list of Airbnb properties by locality with bed capacity

### 2. Booking.com (Secondary Source - Validation)
**Method:** Manual sampling to establish ratio

**Process:**
1. Select 5 test localities (Sliema, St Paul's Bay, Valletta, Mellieħa, Żebbuġ-Gozo)
2. For each locality:
   - Search on Booking.com
   - Filters: "Apartments," "Holiday Homes," "Villas" (EXCLUDE hotels)
   - Count total properties
   - Sample 20 properties, note bed capacity
3. Calculate: Booking.com properties ÷ Airbnb properties = Ratio
4. Apply validated ratio to all localities

### 3. NSO Collective Accommodation Statistics
**URL:** https://nso.gov.mt/tourism/
**Data:** Quarterly reports on hotels, guesthouses, hostels

**Latest Data (March 2025):**
- 323 establishments
- 50,203 bed-places
- Available at national and regional level (Malta vs Gozo)

**Limitation:** Not published by locality - need to:
- Contact NSO for locality breakdown
- OR use Malta Hotels Directory for manual counting
- OR estimate based on major hotel concentrations

## Calculation Framework

### Step 1: Airbnb Baseline (from Inside Airbnb data)
```
For each locality:
  - Airbnb Properties = COUNT(properties in locality)
  - Airbnb Beds = SUM(accommodates field)
```

### Step 2: Estimate Other Platforms
```
Booking.com Ratio = 0.15 to 0.25 (validate through sampling)

For each locality:
  - Estimated Booking.com Properties = Airbnb Properties × Ratio
  - Estimated Booking.com Beds = Airbnb Beds × Ratio
  - Total Vacation Rental Properties = Airbnb + Booking.com
  - Total Vacation Rental Beds = Airbnb Beds + Booking.com Beds
```

### Step 3: Add Hotel Capacity
```
For each locality:
  - Hotel Beds = [From NSO data or manual count]
  - Total Accommodation Beds = Vacation Rental Beds + Hotel Beds
```

## Expected Results by Locality Type

### High Tourism Localities (>500 Airbnb properties):
- Sliema, St Julian's, St Paul's Bay, Valletta, Mellieħa
- Expected: 1,000-2,000+ vacation rental properties
- Expected: 4,000-8,000+ vacation rental beds
- High hotel concentration

### Medium Tourism Localities (100-500 Airbnb properties):
- Gżira, Msida, Swieqi, Qawra, Buġibba, Marsascala
- Expected: 150-600 vacation rental properties
- Expected: 600-2,500 vacation rental beds
- Moderate hotel presence

### Low Tourism Localities (<100 Airbnb properties):
- Most inland/residential areas
- Expected: <150 vacation rental properties
- Expected: <500 vacation rental beds
- Few or no hotels

## Validation Checks

### National Totals Should Approximate:
- **Airbnb Properties:** ~8,000-10,000
- **Total Vacation Rental Properties:** ~10,000-12,000
- **Total Vacation Rental Beds:** ~40,000-50,000
- **Hotel Beds:** ~50,000
- **GRAND TOTAL:** ~90,000-100,000 beds

### Cross-Checks:
1. Compare against NSO tourist arrival data
2. Compare against MTA licensed properties (~5,700)
3. Verify top localities match known tourism hotspots
4. Check if bed-per-property ratios are reasonable (3-5 beds average)

## Limitations and Assumptions

### Data Quality Issues:
1. **Platform Coverage:** Airbnb dominant but not complete
2. **Double Listings:** Some properties on multiple platforms (ratio helps account for this)
3. **Unlicensed Properties:** Data includes illegal rentals (~45% unlicensed)
4. **Seasonal Variation:** December snapshot may not reflect summer availability
5. **Hotel Data:** Locality-level breakdown not publicly available

### Assumptions:
1. Booking.com ratio is consistent across localities (15-25%)
2. Average beds per property is ~4.1 (from 2019 study)
3. Other platforms (Vrbo, local sites) are <5% of market
4. Hotel distribution follows known tourism patterns

## Output Format

### CSV Columns:
```
locality_name
airbnb_properties
airbnb_beds
avg_beds_per_property
estimated_bookingcom_properties
estimated_bookingcom_beds
total_vacation_rental_properties
total_vacation_rental_beds
estimated_hotel_beds
total_accommodation_beds
airbnb_avg_price
airbnb_avg_availability_days
```

## Manual Booking.com Sampling Protocol

### For Each Test Locality:

1. **Go to:** www.booking.com
2. **Search:** "[Locality name], Malta"
3. **Set Dates:** Use off-peak dates (avoid holidays) for consistent availability
4. **Apply Filters:**
   - Property Type: ✓ Apartments, ✓ Holiday Homes, ✓ Villas, ✓ Vacation Rentals
   - Property Type: ✗ Hotels, ✗ Guesthouses, ✗ B&Bs, ✗ Hostels
5. **Count:** Note total properties shown
6. **Sample:** Review first 20 listings, record:
   - Property name
   - Sleeps (guests)
   - Note if property seems to be same as Airbnb listing (similar photos/description)
7. **Calculate:**
   - Total Booking.com properties in locality
   - Average beds per property
   - Estimated overlap with Airbnb (if detectable)

### Expected Booking.com to Airbnb Ratios:
- **High tourism areas:** 15-20% (Airbnb dominates)
- **Mid-range areas:** 20-25% (more Booking.com presence)
- **Low tourism areas:** 25-30% (smaller absolute numbers, higher variance)

## Timeline

### Quick Analysis (4-6 hours):
- Download Inside Airbnb data: 15 min
- Process Airbnb data by locality: 1 hour
- Sample 5 localities on Booking.com: 2-3 hours
- Apply ratios and generate report: 1 hour

### Comprehensive Analysis (2-3 days):
- Above steps: 6 hours
- Manual Booking.com count for top 20 localities: 6-8 hours
- Hotel capacity research/estimation: 4-6 hours
- Validation and cross-checking: 2-3 hours
- Report writing and visualization: 2-3 hours

## Next Steps After Data Collection

1. Identify localities with highest/lowest capacity
2. Calculate capacity per capita for each locality
3. Map spatial distribution
4. Compare to population density
5. Identify underserved or oversaturated areas
6. Recommendations for tourism planning/policy
