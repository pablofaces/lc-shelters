-- Setup Automated Event Scraping
-- This script sets up weekly automated scraping using pg_cron

-- Enable pg_cron extension (if not already enabled)
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Enable http extension for making HTTP requests
CREATE EXTENSION IF NOT EXISTS http WITH SCHEMA extensions;

-- Create cron job for weekly event scraping
-- Runs every Monday at 2:00 AM
SELECT cron.schedule(
  'scrape-events-weekly',
  '0 2 * * 1',  -- Every Monday at 2:00 AM
  $$
  SELECT extensions.http_post(
    url:='https://dmejdxjbvzltxwrafdub.supabase.co/functions/v1/scrape-events',
    headers:='{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRtZWpkeGpidnpsdHh3cmFmZHViIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjExNDAzMzMsImV4cCI6MjA3NjcxNjMzM30.Voa0u2ywgtEuCTasBmE6qpmNIWPCLrTtRQQE8LK_3gU"}'::jsonb
  );
  $$
);

-- Create cron job for daily impact calculation
-- Runs every day at 3:00 AM (after scraping)
SELECT cron.schedule(
  'calculate-impacts-daily',
  '0 3 * * *',  -- Every day at 3:00 AM
  $$
  -- Calculate impacts for all pending events with coordinates
  INSERT INTO event_stop_impacts (
    event_id,
    stop_id,
    distance_meters,
    impact_score,
    impression_boost_pct,
    distance_decay_factor,
    attendance_factor,
    category_multiplier,
    calculation_method,
    is_active
  )
  SELECT 
    e.id as event_id,
    stops.id as stop_id,
    stops.distance_meters,
    e.impact_multiplier * (1 - stops.distance_meters / e.impact_radius_meters) * LEAST(e.expected_attendance / 1000.0, 2.0) as impact_score,
    GREATEST(0, ROUND((e.impact_multiplier * (1 - stops.distance_meters / e.impact_radius_meters) * LEAST(e.expected_attendance / 1000.0, 2.0) - 1) * 100)) as impression_boost_pct,
    (1 - stops.distance_meters / e.impact_radius_meters) as distance_decay_factor,
    LEAST(e.expected_attendance / 1000.0, 2.0) as attendance_factor,
    e.impact_multiplier as category_multiplier,
    'distance_decay' as calculation_method,
    true as is_active
  FROM events e
  CROSS JOIN LATERAL (
    SELECT 
      b.id,
      ST_Distance(
        ST_SetSRID(ST_MakePoint(e.lng, e.lat), 4326)::geography,
        ST_SetSRID(ST_MakePoint(b.lng, b.lat), 4326)::geography
      ) as distance_meters
    FROM bus_stop_refs b
    WHERE ST_DWithin(
      ST_SetSRID(ST_MakePoint(e.lng, e.lat), 4326)::geography,
      ST_SetSRID(ST_MakePoint(b.lng, b.lat), 4326)::geography,
      e.impact_radius_meters
    )
    AND b.active = true
  ) stops
  WHERE e.lat IS NOT NULL 
    AND e.lng IS NOT NULL
    AND e.status = 'pending'
    AND NOT EXISTS (
      SELECT 1 FROM event_stop_impacts esi 
      WHERE esi.event_id = e.id AND esi.stop_id = stops.id
    );
  $$
);

-- View scheduled jobs
SELECT * FROM cron.job ORDER BY jobname;

-- To unschedule a job (if needed):
-- SELECT cron.unschedule('scrape-events-weekly');
-- SELECT cron.unschedule('calculate-impacts-daily');

-- To manually trigger scraping (for testing):
-- SELECT extensions.http_post(
--   url:='https://dmejdxjbvzltxwrafdub.supabase.co/functions/v1/scrape-events',
--   headers:='{"Content-Type": "application/json", "Authorization": "Bearer YOUR_KEY"}'::jsonb
-- );
