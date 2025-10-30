import { supabase } from '../infra/supabase/client';

async function seedBusStops() {
  console.log('🌱 Seeding bus stops data...');

  try {
    // Insert sample tenants
    const { data: tenantsData, error: tenantsError } = await supabase
      .from('tenants')
      .upsert([
        {
          id: 'tenant-valletta',
          name: 'Valletta Local Council',
          type: 'LocalCouncil',
          region: 'Central',
          contact_email: 'info@vallettalc.gov.mt',
          contact_phone: '+356 2123 4567',
          active: true
        },
        {
          id: 'tenant-sliema',
          name: 'Sliema Local Council',
          type: 'LocalCouncil',
          region: 'North',
          contact_email: 'info@sliemalc.gov.mt',
          contact_phone: '+356 2134 5678',
          active: true
        },
        {
          id: 'tenant-mosta',
          name: 'Mosta Local Council',
          type: 'LocalCouncil',
          region: 'Central',
          contact_email: 'info@mostalc.gov.mt',
          contact_phone: '+356 2145 6789',
          active: true
        },
        {
          id: 'tenant-birkirkara',
          name: 'Birkirkara Local Council',
          type: 'LocalCouncil',
          region: 'Central',
          contact_email: 'info@birkirkaralc.gov.mt',
          contact_phone: '+356 2145 6780',
          active: true
        },
        {
          id: 'tenant-faces',
          name: 'Faces NGO',
          type: 'Faces',
          region: 'National',
          contact_email: 'info@faces.org.mt',
          contact_phone: '+356 2123 0000',
          active: true
        }
      ], { onConflict: 'id' })
      .select();

    if (tenantsError) {
      console.error('Error seeding tenants:', tenantsError);
      return;
    }

    console.log('✅ Tenants seeded:', tenantsData?.length || 0);

    // Insert bus stops for each tenant
    const busStopsData = [
      // Valletta
      { id: 'bs-valletta-001', tm_ref: 'VLT-001', tenant_id: 'tenant-valletta', street_name: 'Republic Street', locality: 'Valletta', lat: 35.8989, lng: 14.5146, active: true, priority: 1 },
      { id: 'bs-valletta-002', tm_ref: 'VLT-002', tenant_id: 'tenant-valletta', street_name: 'Kingsway', locality: 'Valletta', lat: 35.8972, lng: 14.5138, active: true, priority: 2 },
      { id: 'bs-valletta-003', tm_ref: 'VLT-003', tenant_id: 'tenant-valletta', street_name: 'St. John\'s Street', locality: 'Valletta', lat: 35.8995, lng: 14.5162, active: true, priority: 3 },
      { id: 'bs-valletta-004', tm_ref: 'VLT-004', tenant_id: 'tenant-valletta', street_name: 'Merchant Street', locality: 'Valletta', lat: 35.8968, lng: 14.5129, active: true, priority: 4 },
      { id: 'bs-valletta-005', tm_ref: 'VLT-005', tenant_id: 'tenant-valletta', street_name: 'South Street', locality: 'Valletta', lat: 35.8956, lng: 14.5117, active: true, priority: 5 },

      // Sliema
      { id: 'bs-sliema-001', tm_ref: 'SLM-001', tenant_id: 'tenant-sliema', street_name: 'Tower Road', locality: 'Sliema', lat: 35.9125, lng: 14.5019, active: true, priority: 1 },
      { id: 'bs-sliema-002', tm_ref: 'SLM-002', tenant_id: 'tenant-sliema', street_name: 'The Strand', locality: 'Sliema', lat: 35.9108, lng: 14.5034, active: true, priority: 2 },
      { id: 'bs-sliema-003', tm_ref: 'SLM-003', tenant_id: 'tenant-sliema', street_name: 'Qui-Si-Sana', locality: 'Sliema', lat: 35.9142, lng: 14.5001, active: true, priority: 3 },
      { id: 'bs-sliema-004', tm_ref: 'SLM-004', tenant_id: 'tenant-sliema', street_name: 'High Street', locality: 'Sliema', lat: 35.9131, lng: 14.5028, active: true, priority: 4 },
      { id: 'bs-sliema-005', tm_ref: 'SLM-005', tenant_id: 'tenant-sliema', street_name: 'Manuel Dimech Street', locality: 'Sliema', lat: 35.9099, lng: 14.5047, active: true, priority: 5 },

      // Mosta
      { id: 'bs-mosta-001', tm_ref: 'MST-001', tenant_id: 'tenant-mosta', street_name: 'Constitution Street', locality: 'Mosta', lat: 35.9092, lng: 14.4256, active: true, priority: 1 },
      { id: 'bs-mosta-002', tm_ref: 'MST-002', tenant_id: 'tenant-mosta', street_name: 'Republic Street', locality: 'Mosta', lat: 35.9089, lng: 14.4268, active: true, priority: 2 },
      { id: 'bs-mosta-003', tm_ref: 'MST-003', tenant_id: 'tenant-mosta', street_name: 'Victory Square', locality: 'Mosta', lat: 35.9101, lng: 14.4249, active: true, priority: 3 },
      { id: 'bs-mosta-004', tm_ref: 'MST-004', tenant_id: 'tenant-mosta', street_name: 'Church Square', locality: 'Mosta', lat: 35.9078, lng: 14.4275, active: true, priority: 4 },
      { id: 'bs-mosta-005', tm_ref: 'MST-005', tenant_id: 'tenant-mosta', street_name: 'Pjazza Rotunda', locality: 'Mosta', lat: 35.9065, lng: 14.4282, active: true, priority: 5 },

      // Birkirkara
      { id: 'bs-birkirkara-001', tm_ref: 'BKR-001', tenant_id: 'tenant-birkirkara', street_name: 'Main Street', locality: 'Birkirkara', lat: 35.8974, lng: 14.4614, active: true, priority: 1 },
      { id: 'bs-birkirkara-002', tm_ref: 'BKR-002', tenant_id: 'tenant-birkirkara', street_name: 'High Street', locality: 'Birkirkara', lat: 35.8968, lng: 14.4621, active: true, priority: 2 },
      { id: 'bs-birkirkara-003', tm_ref: 'BKR-003', tenant_id: 'tenant-birkirkara', street_name: 'Valley Road', locality: 'Birkirkara', lat: 35.8989, lng: 14.4602, active: true, priority: 3 },
      { id: 'bs-birkirkara-004', tm_ref: 'BKR-004', tenant_id: 'tenant-birkirkara', street_name: 'St. Helen\'s Street', locality: 'Birkirkara', lat: 35.8956, lng: 14.4635, active: true, priority: 4 },
      { id: 'bs-birkirkara-005', tm_ref: 'BKR-005', tenant_id: 'tenant-birkirkara', street_name: 'Old Railway Road', locality: 'Birkirkara', lat: 35.8998, lng: 14.4597, active: true, priority: 5 },

      // Faces (national)
      { id: 'bs-faces-001', tm_ref: 'FCS-001', tenant_id: 'tenant-faces', street_name: 'University Avenue', locality: 'Msida', lat: 35.8979, lng: 14.4824, active: true, priority: 1 },
      { id: 'bs-faces-002', tm_ref: 'FCS-002', tenant_id: 'tenant-faces', street_name: 'St. Julian\'s Bay', locality: 'St. Julian\'s', lat: 35.9182, lng: 14.4895, active: true, priority: 2 },
      { id: 'bs-faces-003', tm_ref: 'FCS-003', tenant_id: 'tenant-faces', street_name: 'Golden Bay Road', locality: 'Mellieha', lat: 35.9568, lng: 14.3625, active: true, priority: 3 },
      { id: 'bs-faces-004', tm_ref: 'FCS-004', tenant_id: 'tenant-faces', street_name: 'Main Gate Street', locality: 'Victoria', lat: 36.0431, lng: 14.2392, active: true, priority: 4 },
      { id: 'bs-faces-005', tm_ref: 'FCS-005', tenant_id: 'tenant-faces', street_name: 'Freedom Square', locality: 'Zejtun', lat: 35.8556, lng: 14.5333, active: true, priority: 5 }
    ];

    const { data: busStopsResult, error: busStopsError } = await supabase
      .from('bus_stop_refs')
      .upsert(busStopsData, { onConflict: 'id' })
      .select();

    if (busStopsError) {
      console.error('Error seeding bus stops:', busStopsError);
      return;
    }

    console.log('✅ Bus stops seeded:', busStopsResult?.length || 0);
    console.log('🎉 Seed data completed successfully!');

  } catch (error) {
    console.error('❌ Error during seeding:', error);
  }
}

// Run the seed function
seedBusStops();
