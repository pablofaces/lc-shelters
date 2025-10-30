-- Seed data for testing bus shelter applications
-- This migration inserts sample tenants and bus stops for testing purposes

-- Insert sample tenants (Malta local councils)
INSERT INTO tenants (id, name, type, region, contact_email, contact_phone, active)
VALUES
  ('tenant-valletta', 'Valletta Local Council', 'LocalCouncil', 'Central', 'info@vallettalc.gov.mt', '+356 2123 4567', true),
  ('tenant-sliema', 'Sliema Local Council', 'LocalCouncil', 'North', 'info@sliemalc.gov.mt', '+356 2134 5678', true),
  ('tenant-mosta', 'Mosta Local Council', 'LocalCouncil', 'Central', 'info@mostalc.gov.mt', '+356 2145 6789', true),
  ('tenant-birkirkara', 'Birkirkara Local Council', 'LocalCouncil', 'Central', 'info@birkirkaralc.gov.mt', '+356 2145 6780', true),
  ('tenant-faces', 'Faces NGO', 'Faces', 'National', 'info@faces.org.mt', '+356 2123 0000', true)
ON CONFLICT (id) DO NOTHING;

-- Insert sample bus stops for each tenant
-- Valletta Local Council bus stops
INSERT INTO bus_stop_refs (id, tm_ref, tenant_id, street_name, locality, lat, lng, active, priority)
VALUES
  ('bs-valletta-001', 'VLT-001', 'tenant-valletta', 'Republic Street', 'Valletta', 35.8989, 14.5146, true, 1),
  ('bs-valletta-002', 'VLT-002', 'tenant-valletta', 'Kingsway', 'Valletta', 35.8972, 14.5138, true, 2),
  ('bs-valletta-003', 'VLT-003', 'tenant-valletta', 'St. John''s Street', 'Valletta', 35.8995, 14.5162, true, 3),
  ('bs-valletta-004', 'VLT-004', 'tenant-valletta', 'Merchant Street', 'Valletta', 35.8968, 14.5129, true, 4),
  ('bs-valletta-005', 'VLT-005', 'tenant-valletta', 'South Street', 'Valletta', 35.8956, 14.5117, true, 5)
ON CONFLICT (id) DO NOTHING;

-- Sliema Local Council bus stops
INSERT INTO bus_stop_refs (id, tm_ref, tenant_id, street_name, locality, lat, lng, active, priority)
VALUES
  ('bs-sliema-001', 'SLM-001', 'tenant-sliema', 'Tower Road', 'Sliema', 35.9125, 14.5019, true, 1),
  ('bs-sliema-002', 'SLM-002', 'tenant-sliema', 'The Strand', 'Sliema', 35.9108, 14.5034, true, 2),
  ('bs-sliema-003', 'SLM-003', 'tenant-sliema', 'Qui-Si-Sana', 'Sliema', 35.9142, 14.5001, true, 3),
  ('bs-sliema-004', 'SLM-004', 'tenant-sliema', 'High Street', 'Sliema', 35.9131, 14.5028, true, 4),
  ('bs-sliema-005', 'SLM-005', 'tenant-sliema', 'Manuel Dimech Street', 'Sliema', 35.9099, 14.5047, true, 5)
ON CONFLICT (id) DO NOTHING;

-- Mosta Local Council bus stops
INSERT INTO bus_stop_refs (id, tm_ref, tenant_id, street_name, locality, lat, lng, active, priority)
VALUES
  ('bs-mosta-001', 'MST-001', 'tenant-mosta', 'Constitution Street', 'Mosta', 35.9092, 14.4256, true, 1),
  ('bs-mosta-002', 'MST-002', 'tenant-mosta', 'Republic Street', 'Mosta', 35.9089, 14.4268, true, 2),
  ('bs-mosta-003', 'MST-003', 'tenant-mosta', 'Victory Square', 'Mosta', 35.9101, 14.4249, true, 3),
  ('bs-mosta-004', 'MST-004', 'tenant-mosta', 'Church Square', 'Mosta', 35.9078, 14.4275, true, 4),
  ('bs-mosta-005', 'MST-005', 'tenant-mosta', 'Pjazza Rotunda', 'Mosta', 35.9065, 14.4282, true, 5)
ON CONFLICT (id) DO NOTHING;

-- Birkirkara Local Council bus stops
INSERT INTO bus_stop_refs (id, tm_ref, tenant_id, street_name, locality, lat, lng, active, priority)
VALUES
  ('bs-birkirkara-001', 'BKR-001', 'tenant-birkirkara', 'Main Street', 'Birkirkara', 35.8974, 14.4614, true, 1),
  ('bs-birkirkara-002', 'BKR-002', 'tenant-birkirkara', 'High Street', 'Birkirkara', 35.8968, 14.4621, true, 2),
  ('bs-birkirkara-003', 'BKR-003', 'tenant-birkirkara', 'Valley Road', 'Birkirkara', 35.8989, 14.4602, true, 3),
  ('bs-birkirkara-004', 'BKR-004', 'tenant-birkirkara', 'St. Helen''s Street', 'Birkirkara', 35.8956, 14.4635, true, 4),
  ('bs-birkirkara-005', 'BKR-005', 'tenant-birkirkara', 'Old Railway Road', 'Birkirkara', 35.8998, 14.4597, true, 5)
ON CONFLICT (id) DO NOTHING;

-- Faces NGO bus stops (national coverage)
INSERT INTO bus_stop_refs (id, tm_ref, tenant_id, street_name, locality, lat, lng, active, priority)
VALUES
  ('bs-faces-001', 'FCS-001', 'tenant-faces', 'University Avenue', 'Msida', 35.8979, 14.4824, true, 1),
  ('bs-faces-002', 'FCS-002', 'tenant-faces', 'St. Julian''s Bay', 'St. Julian''s', 35.9182, 14.4895, true, 2),
  ('bs-faces-003', 'FCS-003', 'tenant-faces', 'Golden Bay Road', 'Mellieha', 35.9568, 14.3625, true, 3),
  ('bs-faces-004', 'FCS-004', 'tenant-faces', 'Main Gate Street', 'Victoria', 36.0431, 14.2392, true, 4),
  ('bs-faces-005', 'FCS-005', 'tenant-faces', 'Freedom Square', 'Zejtun', 35.8556, 14.5333, true, 5)
ON CONFLICT (id) DO NOTHING;
