
-- Calculate and update households for all localities
UPDATE nso_locality_data
SET households = ROUND(population / 2.7)
WHERE population IS NOT NULL;

-- Verify the calculation
SELECT 
  locality,
  population,
  households,
  ROUND(population::numeric / households, 2) as persons_per_household
FROM nso_locality_data
WHERE households IS NOT NULL
ORDER BY population DESC
LIMIT 10;
