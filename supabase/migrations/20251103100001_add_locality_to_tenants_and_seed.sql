-- Add locality_id to tenants table and seed real Malta local councils

-- Add locality_id column to tenants
ALTER TABLE tenants 
ADD COLUMN IF NOT EXISTS locality_id UUID REFERENCES localities(id);

-- Create index for locality lookups
CREATE INDEX IF NOT EXISTS idx_tenants_locality_id ON tenants(locality_id);

-- Insert all 75 Malta local councils with proper locality links
-- Only insert if they don't already exist
INSERT INTO tenants (name, type, contact_email, contact_phone, active, locality_id)
SELECT 
  t.name,
  'LocalCouncil'::text,
  LOWER(REPLACE(REPLACE(t.name, ' ', ''), '''', '')) || '@localcouncil.gov.mt',
  '+356 2000 0000',
  true,
  l.id
FROM (VALUES
  ('Attard Local Council', 'ATD'),
  ('Balzan Local Council', 'BZN'),
  ('Birgu Local Council', 'BRG'),
  ('Birkirkara Local Council', 'BKR'),
  ('Birzebbuga Local Council', 'BBG'),
  ('Bormla Local Council', 'BRM'),
  ('Dingli Local Council', 'DNG'),
  ('Fgura Local Council', 'FGR'),
  ('Floriana Local Council', 'FLR'),
  ('Fontana Local Council', 'FTN'),
  ('Ghajnsielem Local Council', 'GSM'),
  ('Gharb Local Council', 'GRB'),
  ('Gharghur Local Council', 'GRG'),
  ('Ghasri Local Council', 'GSR'),
  ('Ghaxaq Local Council', 'GXQ'),
  ('Gudja Local Council', 'GUD'),
  ('Gzira Local Council', 'GZR'),
  ('Hamrun Local Council', 'HMR'),
  ('Iklin Local Council', 'IKL'),
  ('Isla Local Council', 'ISL'),
  ('Kalkara Local Council', 'KLK'),
  ('Kercem Local Council', 'KCM'),
  ('Kirkop Local Council', 'KKP'),
  ('Lija Local Council', 'LJA'),
  ('Luqa Local Council', 'LQA'),
  ('Marsa Local Council', 'MRS'),
  ('Marsaskala Local Council', 'MSK'),
  ('Marsaxlokk Local Council', 'MSX'),
  ('Mdina Local Council', 'MDN'),
  ('Mellieha Local Council', 'MLH'),
  ('Mgarr Local Council', 'MGR'),
  ('Mosta Local Council', 'MST'),
  ('Mqabba Local Council', 'MQB'),
  ('Msida Local Council', 'MSD'),
  ('Mtarfa Local Council', 'MTR'),
  ('Munxar Local Council', 'MNR'),
  ('Nadur Local Council', 'NDR'),
  ('Naxxar Local Council', 'NXR'),
  ('Paola Local Council', 'PLA'),
  ('Pembroke Local Council', 'PEM'),
  ('Pieta'' Local Council', 'PTA'),
  ('Qala Local Council', 'QLA'),
  ('Qormi Local Council', 'QRM'),
  ('Qrendi Local Council', 'QRN'),
  ('Rabat Gozo Local Council', 'VCT'),
  ('Rabat Malta Local Council', 'RBT'),
  ('Safi Local Council', 'SAF'),
  ('San Giljan Local Council', 'STJ'),
  ('San Gwann Local Council', 'SGN'),
  ('San Lawrenz Local Council', 'SLR'),
  ('San Pawl il-Bahar Local Council', 'SPB'),
  ('Sannat Local Council', 'SNT'),
  ('Santa Lucija Local Council', 'SLC'),
  ('Santa Venera Local Council', 'SVN'),
  ('Siggiewi Local Council', 'SGW'),
  ('Sliema Local Council', 'SLM'),
  ('Swieqi Local Council', 'SWQ'),
  ('Ta'' Xbiex Local Council', 'TXB'),
  ('Tarxien Local Council', 'TRX'),
  ('Valletta Local Council', 'VLT'),
  ('Xaghra Local Council', 'XGR'),
  ('Xewkija Local Council', 'XKA'),
  ('Xghajra Local Council', 'XJA'),
  ('Zabbar Local Council', 'ZBR'),
  ('Zebbug Gozo Local Council', 'ZBG'),
  ('Zebbug Malta Local Council', 'ZBM'),
  ('Zejtun Local Council', 'ZTN'),
  ('Zurrieq Local Council', 'ZRQ')
) AS t(name, locality_code)
LEFT JOIN localities l ON l.code = t.locality_code
WHERE NOT EXISTS (
  SELECT 1 FROM tenants WHERE tenants.name = t.name
);

-- Insert Regional Councils (no specific locality)
-- Only insert if they don't already exist
INSERT INTO tenants (name, type, contact_email, contact_phone, active, locality_id)
SELECT * FROM (VALUES
  ('Kunsill Reġjonali Għawdex', 'LocalCouncil', 'ghawdex@regionalcouncil.gov.mt', '+356 2000 0001', true, NULL::uuid),
  ('Kunsill Reġjonali Lvant', 'LocalCouncil', 'lvant@regionalcouncil.gov.mt', '+356 2000 0002', true, NULL::uuid),
  ('Kunsill Reġjonali Nofsinhar', 'LocalCouncil', 'nofsinhar@regionalcouncil.gov.mt', '+356 2000 0003', true, NULL::uuid),
  ('Kunsill Reġjonali Port', 'LocalCouncil', 'port@regionalcouncil.gov.mt', '+356 2000 0004', true, NULL::uuid),
  ('Kunsill Reġjonali Punent', 'LocalCouncil', 'punent@regionalcouncil.gov.mt', '+356 2000 0005', true, NULL::uuid),
  ('Kunsill Reġjonali Tramuntana', 'LocalCouncil', 'tramuntana@regionalcouncil.gov.mt', '+356 2000 0006', true, NULL::uuid)
) AS t(name, type, contact_email, contact_phone, active, locality_id)
WHERE NOT EXISTS (
  SELECT 1 FROM tenants WHERE tenants.name = t.name
);

-- Add comment
COMMENT ON COLUMN tenants.locality_id IS 'Links tenant to a specific locality (town/village). NULL for regional councils and Faces NGO.';
