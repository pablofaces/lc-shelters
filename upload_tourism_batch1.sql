
UPDATE nso_locality_data SET
  locality_type = 'urban_tourist',
  airbnb_capacity = 6058,
  hotel_capacity = 5947,
  total_tourist_capacity = 12005,
  annual_avg_tourists = 8693,
  peak_month = 'june',
  low_month = 'january',
  monthly_tourists = '{"january":4214,"february":4565,"march":6633,"april":8974,"may":11315,"june":11405,"july":11405,"august":11405,"september":11405,"october":11405,"november":6321,"december":5267}'::jsonb,
  seasonal_indices = '{"january":0.54,"february":0.59,"march":0.85,"april":1.15,"may":1.45,"june":1.46,"july":1.46,"august":1.46,"september":1.46,"october":1.46,"november":0.81,"december":0.67}'::jsonb,
  updated_at = NOW()
WHERE locality = 'Tas-Sliema';


UPDATE nso_locality_data SET
  locality_type = 'beach_resort',
  airbnb_capacity = 5654,
  hotel_capacity = 5551,
  total_tourist_capacity = 11205,
  annual_avg_tourists = 7938,
  peak_month = 'june',
  low_month = 'january',
  monthly_tourists = '{"january":3496,"february":3787,"march":6191,"april":8376,"may":10561,"june":10645,"july":10645,"august":10645,"september":10645,"october":10645,"november":5244,"december":4370}'::jsonb,
  seasonal_indices = '{"january":0.48,"february":0.52,"march":0.85,"april":1.15,"may":1.45,"june":1.46,"july":1.46,"august":1.46,"september":1.46,"october":1.46,"november":0.72,"december":0.6}'::jsonb,
  updated_at = NOW()
WHERE locality = 'San Pawl Il-Baħar';


UPDATE nso_locality_data SET
  locality_type = 'urban_tourist',
  airbnb_capacity = 5559,
  hotel_capacity = 5457,
  total_tourist_capacity = 11016,
  annual_avg_tourists = 7976,
  peak_month = 'june',
  low_month = 'january',
  monthly_tourists = '{"january":3867,"february":4189,"march":6086,"april":8234,"may":10383,"june":10465,"july":10465,"august":10465,"september":10465,"october":10465,"november":5800,"december":4833}'::jsonb,
  seasonal_indices = '{"january":0.54,"february":0.59,"march":0.85,"april":1.15,"may":1.45,"june":1.46,"july":1.46,"august":1.46,"september":1.46,"october":1.46,"november":0.81,"december":0.67}'::jsonb,
  updated_at = NOW()
WHERE locality = 'San Ġiljan';


UPDATE nso_locality_data SET
  locality_type = 'urban_tourist',
  airbnb_capacity = 4325,
  hotel_capacity = 4246,
  total_tourist_capacity = 8571,
  annual_avg_tourists = 6206,
  peak_month = 'june',
  low_month = 'january',
  monthly_tourists = '{"january":3008,"february":3259,"march":4735,"april":6407,"may":8078,"june":8142,"july":8142,"august":8142,"september":8142,"october":8142,"november":4513,"december":3761}'::jsonb,
  seasonal_indices = '{"january":0.54,"february":0.58,"march":0.85,"april":1.15,"may":1.45,"june":1.46,"july":1.46,"august":1.46,"september":1.46,"october":1.46,"november":0.81,"december":0.68}'::jsonb,
  updated_at = NOW()
WHERE locality = 'Il-Gżira';


UPDATE nso_locality_data SET
  locality_type = 'beach_resort',
  airbnb_capacity = 3037,
  hotel_capacity = 2981,
  total_tourist_capacity = 6018,
  annual_avg_tourists = 4263,
  peak_month = 'june',
  low_month = 'january',
  monthly_tourists = '{"january":1878,"february":2034,"march":3325,"april":4498,"may":5672,"june":5717,"july":5717,"august":5717,"september":5717,"october":5717,"november":2816,"december":2347}'::jsonb,
  seasonal_indices = '{"january":0.48,"february":0.52,"march":0.85,"april":1.15,"may":1.45,"june":1.46,"july":1.46,"august":1.46,"september":1.46,"october":1.46,"november":0.72,"december":0.6}'::jsonb,
  updated_at = NOW()
WHERE locality = 'Il-Mellieħa';


UPDATE nso_locality_data SET
  locality_type = 'city_center',
  airbnb_capacity = 2427,
  hotel_capacity = 2383,
  total_tourist_capacity = 4810,
  annual_avg_tourists = 3634,
  peak_month = 'june',
  low_month = 'january',
  monthly_tourists = '{"january":2063,"february":2235,"march":2658,"april":3595,"may":4533,"june":4570,"july":4570,"august":4570,"september":4570,"october":4570,"november":3095,"december":2579}'::jsonb,
  seasonal_indices = '{"january":0.66,"february":0.71,"march":0.85,"april":1.15,"may":1.45,"june":1.46,"july":1.46,"august":1.46,"september":1.46,"october":1.46,"november":0.99,"december":0.82}'::jsonb,
  updated_at = NOW()
WHERE locality = 'Valletta';


UPDATE nso_locality_data SET
  locality_type = 'urban_tourist',
  airbnb_capacity = 2162,
  hotel_capacity = 2122,
  total_tourist_capacity = 4284,
  annual_avg_tourists = 3102,
  peak_month = 'june',
  low_month = 'january',
  monthly_tourists = '{"january":1504,"february":1629,"march":2367,"april":3202,"may":4038,"june":4070,"july":4070,"august":4070,"september":4070,"october":4070,"november":2256,"december":1880}'::jsonb,
  seasonal_indices = '{"january":0.54,"february":0.59,"march":0.85,"april":1.15,"may":1.45,"june":1.46,"july":1.46,"august":1.46,"september":1.46,"october":1.46,"november":0.81,"december":0.68}'::jsonb,
  updated_at = NOW()
WHERE locality = 'Is-Swieqi';


UPDATE nso_locality_data SET
  locality_type = 'beach_resort',
  airbnb_capacity = 1961,
  hotel_capacity = 1925,
  total_tourist_capacity = 3886,
  annual_avg_tourists = 2753,
  peak_month = 'june',
  low_month = 'january',
  monthly_tourists = '{"january":1212,"february":1313,"march":2147,"april":2905,"may":3663,"june":3692,"july":3692,"august":3692,"september":3692,"october":3692,"november":1819,"december":1516}'::jsonb,
  seasonal_indices = '{"january":0.48,"february":0.52,"march":0.85,"april":1.15,"may":1.45,"june":1.46,"july":1.46,"august":1.46,"september":1.46,"october":1.46,"november":0.72,"december":0.6}'::jsonb,
  updated_at = NOW()
WHERE locality = 'Marsaskala';


UPDATE nso_locality_data SET
  locality_type = 'city_center',
  airbnb_capacity = 1653,
  hotel_capacity = 1623,
  total_tourist_capacity = 3276,
  annual_avg_tourists = 2475,
  peak_month = 'june',
  low_month = 'january',
  monthly_tourists = '{"january":1405,"february":1523,"march":1810,"april":2449,"may":3088,"june":3112,"july":3112,"august":3112,"september":3112,"october":3112,"november":2108,"december":1757}'::jsonb,
  seasonal_indices = '{"january":0.66,"february":0.72,"march":0.85,"april":1.15,"may":1.45,"june":1.46,"july":1.46,"august":1.46,"september":1.46,"october":1.46,"november":0.99,"december":0.83}'::jsonb,
  updated_at = NOW()
WHERE locality = 'L-Imsida';


UPDATE nso_locality_data SET
  locality_type = 'residential',
  airbnb_capacity = 1675,
  hotel_capacity = 303,
  total_tourist_capacity = 1978,
  annual_avg_tourists = 1443,
  peak_month = 'july',
  low_month = 'january',
  monthly_tourists = '{"january":771,"february":836,"march":1093,"april":1479,"may":1864,"june":1710,"july":1879,"august":1879,"september":1800,"october":1879,"november":1157,"december":964}'::jsonb,
  seasonal_indices = '{"january":0.6,"february":0.65,"march":0.85,"april":1.15,"may":1.45,"june":1.33,"july":1.46,"august":1.46,"september":1.4,"october":1.46,"november":0.9,"december":0.75}'::jsonb,
  updated_at = NOW()
WHERE locality = 'Ix-Xagħra';