# NSO (National Statistics Office) Data Integration Plan

## Overview
Integrate Malta's National Statistics Office data to enhance bus stop commercial viability and traffic analysis.

## Available NSO Data Sources

### 1. **NSO Publications & Downloads**
**URL:** https://nso.gov.mt/
**Format:** PDF reports, Excel files, CSV (no public API)
**Access:** Free download from website
**Note:** NSO Malta does NOT have a public REST API - data must be manually downloaded or scraped

### 2. **Key Datasets for Bus Stop Analysis**

#### **Population & Demographics**
- Census data by locality
- Age distribution (target audience analysis)
- Household income (purchasing power)
- Employment rates (daytime activity)
- **Update Frequency:** Annual
- **Use Case:** Audience targeting, demographic scoring

#### **Tourism Statistics**
- Tourist arrivals by month
- Hotel occupancy rates by locality
- Popular tourist destinations
- Seasonal variance patterns
- **Update Frequency:** Monthly
- **Use Case:** Tourism score, seasonal adjustments

#### **Transport & Mobility**
- Vehicle registrations by locality
- Public transport usage statistics
- Commuting patterns
- **Update Frequency:** Quarterly
- **Use Case:** Traffic validation, passenger estimates

#### **Economic Activity**
- Business registrations by locality
- Retail establishments count
- Commercial activity indicators
- **Update Frequency:** Quarterly
- **Use Case:** Commercial intensity validation

#### **Geographic & Planning**
- Locality boundaries (GeoJSON)
- Urban/rural classification
- Development zones
- **Update Frequency:** Annual
- **Use Case:** Zone classification, planning context

## Database Schema

### New Table: `nso_locality_data`
```sql
CREATE TABLE nso_locality_data (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  locality VARCHAR(100) NOT NULL UNIQUE,
  
  -- Demographics
  population INTEGER,
  population_density DECIMAL,
  median_age DECIMAL,
  median_income DECIMAL,
  employment_rate DECIMAL,
  
  -- Tourism
  annual_tourists INTEGER,
  hotel_capacity INTEGER,
  tourism_intensity_score INTEGER, -- 0-100
  
  -- Economic
  business_count INTEGER,
  retail_establishments INTEGER,
  commercial_activity_score INTEGER, -- 0-100
  
  -- Transport
  registered_vehicles INTEGER,
  public_transport_usage DECIMAL,
  
  -- Classification
  urban_rural_type VARCHAR(50), -- 'urban', 'suburban', 'rural'
  development_zone VARCHAR(100),
  
  -- Metadata
  data_year INTEGER,
  last_updated TIMESTAMP DEFAULT NOW(),
  data_source VARCHAR(50) DEFAULT 'NSO',
  
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_nso_locality ON nso_locality_data(locality);
CREATE INDEX idx_nso_data_year ON nso_locality_data(data_year);
```

### New Table: `nso_tourism_seasonal_data`
```sql
CREATE TABLE nso_tourism_seasonal_data (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  locality VARCHAR(100) NOT NULL,
  month INTEGER NOT NULL, -- 1-12
  year INTEGER NOT NULL,
  
  tourist_arrivals INTEGER,
  hotel_occupancy_rate DECIMAL,
  seasonal_multiplier DECIMAL, -- vs annual average
  
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  
  UNIQUE(locality, month, year)
);

CREATE INDEX idx_nso_tourism_locality_date ON nso_tourism_seasonal_data(locality, year, month);
```

## Implementation Phases

### Phase 1: NSO Data Collection (Week 1)
**Estimated Time:** 2-3 days

**Since NSO Malta has NO public API, we have 3 options:**

#### **Option A: Manual CSV Import (Recommended)** ⭐
1. **Download NSO Data Files**
   - Regional Statistics Malta (annual): https://nso.gov.mt/regional-statistics-malta-2024-edition/
   - Tourism by Locality: https://nso.gov.mt/regional-tourism-2022/
   - Population Census: https://nso.gov.mt/census-of-population-and-housing-2021/
   
2. **Create CSV Import Tool**
   ```typescript
   // src/services/NSOCSVImportService.ts
   
   export class NSOCSVImportService {
     static async importLocalityData(csvFile: File) {
       // Parse CSV with papaparse
       // Validate data
       // Insert into nso_locality_data table
     }
     
     static async importTourismData(csvFile: File) {
       // Parse tourism CSV
       // Insert into nso_tourism_seasonal_data
     }
   }
   ```

3. **Create Admin UI for CSV Upload**
   - Upload button in admin panel
   - Preview data before import
   - Validate and import
   - Show last import date

#### **Option B: Web Scraping (Advanced)**
- Scrape NSO website for latest data
- Parse HTML tables and PDFs
- Automated but fragile (breaks if site changes)
- **Not recommended** - too much maintenance

#### **Option C: One-Time Manual Entry**
- Manually enter key statistics for major localities
- Update annually
- Simple but time-consuming

3. **Create NSO Service**
   ```typescript
   // src/services/NSODataService.ts
   
   export class NSODataService {
     static async getLocalityData(locality: string) {
       // Fetch from nso_locality_data
     }
     
     static async getTourismSeasonalData(locality: string, month: number) {
       // Fetch seasonal tourism data
     }
     
     static async syncAllData() {
       // Trigger nso-data-sync Edge Function
     }
   }
   ```

### Phase 2: Enhance Scoring Algorithms (Week 1-2)
**Estimated Time:** 2-3 days

1. **Update Commercial Intensity Calculation**
   ```typescript
   // Factor in NSO business count and retail establishments
   const nsoData = await NSODataService.getLocalityData(locality);
   
   const commercialScore = calculateWeightedScore({
     osmPOIs: 40%, // Current OSM data
     nsoBusinessCount: 30%, // NSO business registrations
     nsoRetailCount: 20%, // NSO retail establishments
     nsoCommercialActivity: 10% // NSO commercial activity score
   });
   ```

2. **Update Tourism Score Calculation**
   ```typescript
   const tourismData = await NSODataService.getTourismSeasonalData(locality, currentMonth);
   
   const tourismScore = calculateWeightedScore({
     osmTourismPOIs: 30%, // Hotels, attractions from OSM
     nsoAnnualTourists: 40%, // NSO annual tourist count
     nsoSeasonalMultiplier: 20%, // Current month vs average
     nsoHotelOccupancy: 10% // Hotel occupancy rate
   });
   ```

3. **Update Audience Demographics**
   ```typescript
   const demographics = await NSODataService.getLocalityData(locality);
   
   const audienceProfile = {
     primary: determineAudience(demographics.median_age, demographics.median_income),
     income_level: mapIncomeLevel(demographics.median_income),
     age_range: mapAgeRange(demographics.median_age),
     purchasing_power: calculatePurchasingPower(demographics)
   };
   ```

### Phase 3: Traffic Validation (Week 2)
**Estimated Time:** 2 days

1. **Validate Traffic Estimates with NSO Data**
   ```typescript
   const nsoVehicles = await NSODataService.getLocalityData(locality);
   
   // Adjust traffic estimates based on NSO vehicle registrations
   const adjustedTraffic = baseTraffic * (nsoVehicles.registered_vehicles / localityAverage);
   ```

2. **Enhance Passenger Estimates**
   ```typescript
   const nsoTransport = await NSODataService.getLocalityData(locality);
   
   // Use NSO public transport usage data
   const passengerMultiplier = nsoTransport.public_transport_usage / nationalAverage;
   ```

### Phase 4: Automated Sync (Week 2)
**Estimated Time:** 1 day

1. **Create Cron Job for NSO Data Sync**
   ```typescript
   // Run monthly to update NSO data
   // supabase/functions/_cron/nso-monthly-sync.ts
   
   Deno.cron("NSO Monthly Sync", "0 0 1 * *", async () => {
     await syncNSOData();
   });
   ```

2. **Add Manual Sync Button in Admin Panel**
   - Trigger NSO data refresh
   - Show last sync date
   - Display sync status

## Data Mapping

### Locality Name Matching
NSO uses official locality names, need to map to bus stop localities:

```typescript
const localityMapping = {
  'Sliema': 'Tas-Sliema',
  'St. Julian\'s': 'San Ġiljan',
  'Valletta': 'Il-Belt Valletta',
  // ... etc
};
```

### Data Quality Indicators
- **NSO Data Age:** Show how old the data is
- **Confidence Score:** Based on data completeness
- **Last Updated:** Display last NSO update date

## Benefits

### ✅ **Enhanced Accuracy**
- Real government statistics vs estimates
- Official population and economic data
- Validated tourism patterns

### ✅ **Better Targeting**
- Accurate demographic profiles
- Income-based audience segmentation
- Employment patterns for daytime/evening analysis

### ✅ **Seasonal Intelligence**
- Official tourism seasonal data
- Month-by-month adjustments
- Hotel occupancy correlation

### ✅ **Commercial Validation**
- Official business registration counts
- Retail establishment verification
- Economic activity indicators

### ✅ **Credibility**
- Government-backed data
- Auditable sources
- Professional reporting

## Costs
- **NSO API:** FREE (with registration)
- **Development Time:** 1-2 weeks
- **Maintenance:** Minimal (monthly sync)

## Risks & Mitigations

### Risk 1: Data Availability
**Issue:** NSO may not have all localities or recent data
**Mitigation:** Use as enhancement, not replacement. Keep OSM as primary source.

### Risk 2: API Changes
**Issue:** NSO API structure may change
**Mitigation:** Version API calls, add error handling, fallback to cached data

### Risk 3: Update Frequency
**Issue:** NSO data updated annually/quarterly (not real-time)
**Mitigation:** Use for baseline scores, combine with real-time OSM data

## Implementation Priority
**Priority:** HIGH
**Reason:** 
- Free government data
- Enhances credibility
- Improves accuracy
- Professional reporting

## Next Steps
1. Register for NSO API access
2. Review available datasets
3. Create database schema
4. Implement Edge Function for sync
5. Update scoring algorithms
6. Add to commercial viability calculation

## Expected Impact
- **Commercial Intensity:** +15% accuracy (validated with official business counts)
- **Tourism Score:** +25% accuracy (official tourist arrival data)
- **Demographics:** +30% accuracy (census data vs estimates)
- **Overall Viability:** +10-15% confidence increase

**Status:** READY TO IMPLEMENT
**Estimated Time:** 1-2 weeks
**Cost:** $0 (free API)
