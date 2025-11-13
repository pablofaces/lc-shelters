-- Create table for bus stop passenger data
CREATE TABLE IF NOT EXISTS bus_stop_passenger_data (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bus_stop_id TEXT NOT NULL REFERENCES bus_stop_refs(tm_ref) ON DELETE CASCADE,
  year INTEGER NOT NULL CHECK (year >= 2000 AND year <= 2100),
  month INTEGER NOT NULL CHECK (month >= 1 AND month <= 12),
  passenger_count INTEGER NOT NULL CHECK (passenger_count >= 0),
  
  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Ensure unique combination of bus stop, year, and month
  UNIQUE(bus_stop_id, year, month)
);

-- Create indexes for efficient querying
CREATE INDEX idx_bus_stop_passenger_data_bus_stop_id ON bus_stop_passenger_data(bus_stop_id);
CREATE INDEX idx_bus_stop_passenger_data_year_month ON bus_stop_passenger_data(year, month);
CREATE INDEX idx_bus_stop_passenger_data_date_range ON bus_stop_passenger_data(year, month, bus_stop_id);

-- Add RLS policies
ALTER TABLE bus_stop_passenger_data ENABLE ROW LEVEL SECURITY;

-- Allow all authenticated users to read passenger data
CREATE POLICY "Allow authenticated users to read passenger data"
  ON bus_stop_passenger_data
  FOR SELECT
  TO authenticated
  USING (true);

-- Only Faces users can insert/update/delete passenger data
CREATE POLICY "Allow Faces to manage passenger data"
  ON bus_stop_passenger_data
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM tenant_members tm
      JOIN tenants t ON t.id = tm.tenant_id
      WHERE tm.user_id = auth.uid()
        AND tm.active = true
        AND t.type = 'Faces'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM tenant_members tm
      JOIN tenants t ON t.id = tm.tenant_id
      WHERE tm.user_id = auth.uid()
        AND tm.active = true
        AND t.type = 'Faces'
    )
  );

-- Add trigger for updated_at
CREATE TRIGGER update_bus_stop_passenger_data_updated_at
  BEFORE UPDATE ON bus_stop_passenger_data
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Add helpful comments
COMMENT ON TABLE bus_stop_passenger_data IS 'Monthly passenger count data for each bus stop';
COMMENT ON COLUMN bus_stop_passenger_data.bus_stop_id IS 'TM reference number from bus_stop_refs table';
COMMENT ON COLUMN bus_stop_passenger_data.year IS 'Year of the passenger count';
COMMENT ON COLUMN bus_stop_passenger_data.month IS 'Month of the passenger count (1-12)';
COMMENT ON COLUMN bus_stop_passenger_data.passenger_count IS 'Number of passengers for this bus stop in this month';
