-- NSO Locality Data Table
-- Stores National Statistics Office data for Malta localities

CREATE TABLE IF NOT EXISTS nso_locality_data (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  locality VARCHAR(100) NOT NULL UNIQUE,
  
  -- Demographics
  population INTEGER,
  population_density DECIMAL,
  median_age DECIMAL,
  households INTEGER,
  median_income DECIMAL,
  employment_rate DECIMAL,
  
  -- Economic
  business_count INTEGER,
  retail_establishments INTEGER,
  commercial_establishments INTEGER,
  
  -- Tourism
  annual_tourists INTEGER,
  hotel_capacity INTEGER,
  tourism_intensity_score INTEGER, -- 0-100
  
  -- Transport
  daily_commuters INTEGER,
  public_transport_usage DECIMAL,
  
  -- Metadata
  data_year INTEGER,
  notes TEXT,
  last_updated TIMESTAMP DEFAULT NOW(),
  
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_nso_locality ON nso_locality_data(locality);
CREATE INDEX IF NOT EXISTS idx_nso_data_year ON nso_locality_data(data_year);

-- Enable RLS
ALTER TABLE nso_locality_data ENABLE ROW LEVEL SECURITY;

-- RLS Policies (read-only for authenticated users)
CREATE POLICY "Allow read access to all authenticated users"
  ON nso_locality_data
  FOR SELECT
  TO authenticated
  USING (true);

-- Only admins can insert/update/delete
CREATE POLICY "Allow admin full access"
  ON nso_locality_data
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM tenant_members tm
      JOIN tenants t ON t.id = tm.tenant_id
      WHERE tm.user_id = auth.uid()
        AND t.type = 'Faces'
        AND tm.role IN ('Admin', 'Owner')
    )
  );

COMMENT ON TABLE nso_locality_data IS 'National Statistics Office data for Malta localities - used for commercial viability calculations and confidence scoring';
