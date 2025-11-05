-- Create localities table for Malta local councils
-- This table stores all 68 localities (towns/villages) in Malta and Gozo

CREATE TABLE IF NOT EXISTS localities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create index on code for fast lookups
CREATE INDEX IF NOT EXISTS idx_localities_code ON localities(code);

-- Enable RLS
ALTER TABLE localities ENABLE ROW LEVEL SECURITY;

-- Allow public read access to localities (reference data)
CREATE POLICY "Allow public read access to localities"
ON localities
FOR SELECT
TO public
USING (true);

-- Insert all 68 Malta localities
INSERT INTO localities (code, name) VALUES
('ATD', 'Attard'),
('BZN', 'Balzan'),
('BRG', 'Birgu'),
('BKR', 'Birkirkara'),
('BBG', 'Birzebbuga'),
('BRM', 'Bormla'),
('DNG', 'Dingli'),
('FGR', 'Fgura'),
('FLR', 'Floriana'),
('FTN', 'Fontana'),
('GSM', 'Ghajnsielem'),
('GRB', 'Gharb'),
('GRG', 'Gharghur'),
('GSR', 'Ghasri'),
('GXQ', 'Ghaxaq'),
('GUD', 'Gudja'),
('GZR', 'Gzira'),
('HMR', 'Hamrun'),
('IKL', 'Iklin'),
('ISL', 'Isla'),
('KLK', 'Kalkara'),
('KCM', 'Kercem'),
('KKP', 'Kirkop'),
('LJA', 'Lija'),
('LQA', 'Luqa'),
('MRS', 'Marsa'),
('MSK', 'Marsaskala'),
('MSX', 'Marsaxlokk'),
('MDN', 'Mdina'),
('MLH', 'Mellieha'),
('MGR', 'Mgarr'),
('MST', 'Mosta'),
('MQB', 'Mqabba'),
('MSD', 'Msida'),
('MTR', 'Mtarfa'),
('MNR', 'Munxar'),
('NDR', 'Nadur'),
('NXR', 'Naxxar'),
('PLA', 'Paola'),
('PEM', 'Pembroke'),
('PTA', 'Pieta'),
('QLA', 'Qala'),
('QRM', 'Qormi'),
('QRN', 'Qrendi'),
('VCT', 'Rabat'),
('RBT', 'Rabat'),
('SAF', 'Safi'),
('STJ', 'San'),
('SGN', 'San'),
('SLR', 'San Lawrenz'),
('SPB', 'San Pawl il-Bahar'),
('SNT', 'Sannat'),
('SLC', 'Santa Lucija'),
('SVN', 'Santa Venera'),
('SGW', 'Siggiewi'),
('SLM', 'Sliema'),
('SWQ', 'Swieqi'),
('TXB', 'Ta'' Xbiex'),
('TRX', 'Tarxien'),
('VLT', 'Valletta'),
('XGR', 'Xaghra'),
('XKA', 'Xewkija'),
('XJA', 'Xghajra'),
('ZBR', 'Zabbar'),
('ZBG', 'Zebbug'),
('ZBM', 'Zebbug'),
('ZTN', 'Zejtun'),
('ZRQ', 'Zurrieq')
ON CONFLICT (code) DO NOTHING;

-- Add comment
COMMENT ON TABLE localities IS 'Reference table for all Malta and Gozo localities (towns/villages)';
