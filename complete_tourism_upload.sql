
BEGIN;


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


UPDATE nso_locality_data SET
  locality_type = 'city_center',
  airbnb_capacity = 975,
  hotel_capacity = 957,
  total_tourist_capacity = 1932,
  annual_avg_tourists = 1459,
  peak_month = 'june',
  low_month = 'january',
  monthly_tourists = '{"january":829,"february":898,"march":1067,"april":1444,"may":1821,"june":1835,"july":1835,"august":1835,"september":1835,"october":1835,"november":1243,"december":1036}'::jsonb,
  seasonal_indices = '{"january":0.66,"february":0.72,"march":0.85,"april":1.15,"may":1.45,"june":1.46,"july":1.46,"august":1.46,"september":1.46,"october":1.46,"november":0.99,"december":0.82}'::jsonb,
  updated_at = NOW()
WHERE locality = 'Il-Birgu';


UPDATE nso_locality_data SET
  locality_type = 'residential',
  airbnb_capacity = 863,
  hotel_capacity = 847,
  total_tourist_capacity = 1710,
  annual_avg_tourists = 1247,
  peak_month = 'july',
  low_month = 'january',
  monthly_tourists = '{"january":667,"february":722,"march":945,"april":1278,"may":1612,"june":1478,"july":1625,"august":1625,"september":1556,"october":1625,"november":1000,"december":834}'::jsonb,
  seasonal_indices = '{"january":0.6,"february":0.65,"march":0.85,"april":1.15,"may":1.45,"june":1.33,"july":1.46,"august":1.46,"september":1.4,"october":1.46,"november":0.9,"december":0.75}'::jsonb,
  updated_at = NOW()
WHERE locality = 'San Ġwann';


UPDATE nso_locality_data SET
  locality_type = 'residential',
  airbnb_capacity = 1246,
  hotel_capacity = 225,
  total_tourist_capacity = 1471,
  annual_avg_tourists = 1073,
  peak_month = 'july',
  low_month = 'january',
  monthly_tourists = '{"january":574,"february":621,"march":813,"april":1100,"may":1386,"june":1272,"july":1397,"august":1397,"september":1339,"october":1397,"november":861,"december":717}'::jsonb,
  seasonal_indices = '{"january":0.6,"february":0.65,"march":0.85,"april":1.15,"may":1.45,"june":1.33,"july":1.46,"august":1.46,"september":1.4,"october":1.46,"november":0.9,"december":0.75}'::jsonb,
  updated_at = NOW()
WHERE locality = 'Iż-Żebbuġ';


UPDATE nso_locality_data SET
  locality_type = 'residential',
  airbnb_capacity = 682,
  hotel_capacity = 670,
  total_tourist_capacity = 1352,
  annual_avg_tourists = 986,
  peak_month = 'july',
  low_month = 'january',
  monthly_tourists = '{"january":527,"february":571,"march":747,"april":1011,"may":1274,"june":1169,"july":1284,"august":1284,"september":1230,"october":1284,"november":791,"december":659}'::jsonb,
  seasonal_indices = '{"january":0.6,"february":0.65,"march":0.85,"april":1.15,"may":1.45,"june":1.33,"july":1.46,"august":1.46,"september":1.4,"october":1.46,"november":0.9,"december":0.75}'::jsonb,
  updated_at = NOW()
WHERE locality = 'Tal-Pieta''';


UPDATE nso_locality_data SET
  locality_type = 'residential',
  airbnb_capacity = 608,
  hotel_capacity = 597,
  total_tourist_capacity = 1205,
  annual_avg_tourists = 879,
  peak_month = 'july',
  low_month = 'january',
  monthly_tourists = '{"january":470,"february":509,"march":666,"april":901,"may":1136,"june":1042,"july":1145,"august":1145,"september":1097,"october":1145,"november":705,"december":587}'::jsonb,
  seasonal_indices = '{"january":0.6,"february":0.65,"march":0.85,"april":1.15,"may":1.45,"june":1.33,"july":1.46,"august":1.46,"september":1.4,"october":1.46,"november":0.9,"december":0.75}'::jsonb,
  updated_at = NOW()
WHERE locality = 'Il-Ħamrun';


UPDATE nso_locality_data SET
  locality_type = 'residential',
  airbnb_capacity = 535,
  hotel_capacity = 525,
  total_tourist_capacity = 1060,
  annual_avg_tourists = 773,
  peak_month = 'july',
  low_month = 'january',
  monthly_tourists = '{"january":413,"february":448,"march":586,"april":792,"may":999,"june":916,"july":1007,"august":1007,"september":965,"october":1007,"november":620,"december":517}'::jsonb,
  seasonal_indices = '{"january":0.6,"february":0.65,"march":0.85,"april":1.15,"may":1.45,"june":1.33,"july":1.46,"august":1.46,"september":1.4,"october":1.46,"november":0.9,"december":0.75}'::jsonb,
  updated_at = NOW()
WHERE locality = 'Floriana';


UPDATE nso_locality_data SET
  locality_type = 'beach_resort',
  airbnb_capacity = 518,
  hotel_capacity = 509,
  total_tourist_capacity = 1027,
  annual_avg_tourists = 728,
  peak_month = 'june',
  low_month = 'january',
  monthly_tourists = '{"january":320,"february":347,"march":567,"april":768,"may":968,"june":976,"july":976,"august":976,"september":976,"october":976,"november":481,"december":401}'::jsonb,
  seasonal_indices = '{"january":0.48,"february":0.52,"march":0.85,"april":1.15,"may":1.45,"june":1.46,"july":1.46,"august":1.46,"september":1.46,"october":1.46,"november":0.72,"december":0.6}'::jsonb,
  updated_at = NOW()
WHERE locality = 'Marsaxlokk';


UPDATE nso_locality_data SET
  locality_type = 'residential',
  airbnb_capacity = 793,
  hotel_capacity = 143,
  total_tourist_capacity = 936,
  annual_avg_tourists = 683,
  peak_month = 'july',
  low_month = 'january',
  monthly_tourists = '{"january":365,"february":395,"march":517,"april":700,"may":882,"june":809,"july":889,"august":889,"september":852,"october":889,"november":548,"december":456}'::jsonb,
  seasonal_indices = '{"january":0.6,"february":0.65,"march":0.85,"april":1.15,"may":1.45,"june":1.33,"july":1.46,"august":1.46,"september":1.4,"october":1.46,"november":0.9,"december":0.75}'::jsonb,
  updated_at = NOW()
WHERE locality = 'In-Nadur';


UPDATE nso_locality_data SET
  locality_type = 'residential',
  airbnb_capacity = 790,
  hotel_capacity = 143,
  total_tourist_capacity = 933,
  annual_avg_tourists = 680,
  peak_month = 'july',
  low_month = 'january',
  monthly_tourists = '{"january":364,"february":394,"march":515,"april":697,"may":879,"june":807,"july":886,"august":886,"september":849,"october":886,"november":546,"december":455}'::jsonb,
  seasonal_indices = '{"january":0.6,"february":0.65,"march":0.85,"april":1.15,"may":1.45,"june":1.33,"july":1.46,"august":1.46,"september":1.4,"october":1.46,"november":0.9,"december":0.75}'::jsonb,
  updated_at = NOW()
WHERE locality = 'L-Għarb';


UPDATE nso_locality_data SET
  locality_type = 'residential',
  airbnb_capacity = 784,
  hotel_capacity = 142,
  total_tourist_capacity = 926,
  annual_avg_tourists = 676,
  peak_month = 'july',
  low_month = 'january',
  monthly_tourists = '{"january":361,"february":391,"march":512,"april":692,"may":873,"june":801,"july":880,"august":880,"september":843,"october":880,"november":542,"december":451}'::jsonb,
  seasonal_indices = '{"january":0.6,"february":0.65,"march":0.85,"april":1.15,"may":1.45,"june":1.33,"july":1.46,"august":1.46,"september":1.4,"october":1.46,"november":0.9,"december":0.75}'::jsonb,
  updated_at = NOW()
WHERE locality = 'Il-Munxar';


UPDATE nso_locality_data SET
  locality_type = 'beach_resort',
  airbnb_capacity = 729,
  hotel_capacity = 132,
  total_tourist_capacity = 861,
  annual_avg_tourists = 610,
  peak_month = 'june',
  low_month = 'january',
  monthly_tourists = '{"january":269,"february":291,"march":476,"april":644,"may":811,"june":818,"july":818,"august":818,"september":818,"october":818,"november":403,"december":336}'::jsonb,
  seasonal_indices = '{"january":0.48,"february":0.52,"march":0.85,"april":1.15,"may":1.45,"june":1.46,"july":1.46,"august":1.46,"september":1.46,"october":1.46,"november":0.72,"december":0.6}'::jsonb,
  updated_at = NOW()
WHERE locality = 'Il-Qala';


UPDATE nso_locality_data SET
  locality_type = 'residential',
  airbnb_capacity = 413,
  hotel_capacity = 405,
  total_tourist_capacity = 818,
  annual_avg_tourists = 597,
  peak_month = 'july',
  low_month = 'january',
  monthly_tourists = '{"january":319,"february":346,"march":452,"april":611,"may":771,"june":707,"july":777,"august":777,"september":744,"october":777,"november":479,"december":399}'::jsonb,
  seasonal_indices = '{"january":0.6,"february":0.65,"march":0.85,"april":1.15,"may":1.45,"june":1.33,"july":1.46,"august":1.46,"september":1.4,"october":1.46,"november":0.9,"december":0.75}'::jsonb,
  updated_at = NOW()
WHERE locality = 'Ta'' Xbiex';


UPDATE nso_locality_data SET
  locality_type = 'residential',
  airbnb_capacity = 395,
  hotel_capacity = 388,
  total_tourist_capacity = 783,
  annual_avg_tourists = 571,
  peak_month = 'july',
  low_month = 'january',
  monthly_tourists = '{"january":305,"february":331,"march":433,"april":585,"may":738,"june":677,"july":744,"august":744,"september":713,"october":744,"november":458,"december":382}'::jsonb,
  seasonal_indices = '{"january":0.6,"february":0.65,"march":0.85,"april":1.15,"may":1.45,"june":1.33,"july":1.46,"august":1.46,"september":1.4,"october":1.46,"november":0.9,"december":0.75}'::jsonb,
  updated_at = NOW()
WHERE locality = 'Ir-Rabat';


UPDATE nso_locality_data SET
  locality_type = 'city_center',
  airbnb_capacity = 348,
  hotel_capacity = 342,
  total_tourist_capacity = 690,
  annual_avg_tourists = 522,
  peak_month = 'june',
  low_month = 'january',
  monthly_tourists = '{"january":296,"february":321,"march":381,"april":516,"may":650,"june":656,"july":656,"august":656,"september":656,"october":656,"november":444,"december":370}'::jsonb,
  seasonal_indices = '{"january":0.66,"february":0.72,"march":0.85,"april":1.15,"may":1.45,"june":1.46,"july":1.46,"august":1.46,"september":1.46,"october":1.46,"november":0.99,"december":0.82}'::jsonb,
  updated_at = NOW()
WHERE locality = 'Bormla';


UPDATE nso_locality_data SET
  locality_type = 'residential',
  airbnb_capacity = 570,
  hotel_capacity = 103,
  total_tourist_capacity = 673,
  annual_avg_tourists = 491,
  peak_month = 'july',
  low_month = 'january',
  monthly_tourists = '{"january":262,"february":284,"march":372,"april":503,"may":634,"june":582,"july":639,"august":639,"september":612,"october":639,"november":394,"december":328}'::jsonb,
  seasonal_indices = '{"january":0.6,"february":0.65,"march":0.85,"april":1.15,"may":1.45,"june":1.33,"july":1.46,"august":1.46,"september":1.4,"october":1.46,"november":0.9,"december":0.75}'::jsonb,
  updated_at = NOW()
WHERE locality = 'San Lawrenz';


UPDATE nso_locality_data SET
  locality_type = 'residential',
  airbnb_capacity = 339,
  hotel_capacity = 333,
  total_tourist_capacity = 672,
  annual_avg_tourists = 490,
  peak_month = 'july',
  low_month = 'january',
  monthly_tourists = '{"january":262,"february":284,"march":371,"april":502,"may":633,"june":581,"july":638,"august":638,"september":612,"october":638,"november":393,"december":328}'::jsonb,
  seasonal_indices = '{"january":0.6,"february":0.65,"march":0.85,"april":1.15,"may":1.45,"june":1.33,"july":1.46,"august":1.46,"september":1.4,"october":1.46,"november":0.9,"december":0.75}'::jsonb,
  updated_at = NOW()
WHERE locality = 'L-Imġarr';


UPDATE nso_locality_data SET
  locality_type = 'residential',
  airbnb_capacity = 322,
  hotel_capacity = 316,
  total_tourist_capacity = 638,
  annual_avg_tourists = 465,
  peak_month = 'july',
  low_month = 'january',
  monthly_tourists = '{"january":249,"february":270,"march":352,"april":477,"may":601,"june":552,"july":606,"august":606,"september":581,"october":606,"november":373,"december":311}'::jsonb,
  seasonal_indices = '{"january":0.6,"february":0.65,"march":0.85,"april":1.15,"may":1.45,"june":1.33,"july":1.46,"august":1.46,"september":1.4,"october":1.46,"november":0.9,"december":0.75}'::jsonb,
  updated_at = NOW()
WHERE locality = 'Ħal Għargħur';


UPDATE nso_locality_data SET
  locality_type = 'residential',
  airbnb_capacity = 314,
  hotel_capacity = 308,
  total_tourist_capacity = 622,
  annual_avg_tourists = 454,
  peak_month = 'july',
  low_month = 'january',
  monthly_tourists = '{"january":243,"february":263,"march":344,"april":465,"may":586,"june":538,"july":591,"august":591,"september":566,"october":591,"november":364,"december":303}'::jsonb,
  seasonal_indices = '{"january":0.6,"february":0.65,"march":0.85,"april":1.15,"may":1.45,"june":1.33,"july":1.46,"august":1.46,"september":1.4,"october":1.46,"november":0.9,"december":0.75}'::jsonb,
  updated_at = NOW()
WHERE locality = 'Il-Mosta';


UPDATE nso_locality_data SET
  locality_type = 'residential',
  airbnb_capacity = 478,
  hotel_capacity = 86,
  total_tourist_capacity = 564,
  annual_avg_tourists = 412,
  peak_month = 'july',
  low_month = 'january',
  monthly_tourists = '{"january":220,"february":238,"march":312,"april":422,"may":532,"june":488,"july":536,"august":536,"september":513,"october":536,"november":330,"december":275}'::jsonb,
  seasonal_indices = '{"january":0.6,"february":0.65,"march":0.85,"april":1.15,"may":1.45,"june":1.33,"july":1.46,"august":1.46,"september":1.4,"october":1.46,"november":0.9,"december":0.75}'::jsonb,
  updated_at = NOW()
WHERE locality = 'L-Għasri';


UPDATE nso_locality_data SET
  locality_type = 'residential',
  airbnb_capacity = 437,
  hotel_capacity = 79,
  total_tourist_capacity = 516,
  annual_avg_tourists = 376,
  peak_month = 'july',
  low_month = 'january',
  monthly_tourists = '{"january":201,"february":218,"march":285,"april":386,"may":486,"june":446,"july":490,"august":490,"september":470,"october":490,"november":302,"december":252}'::jsonb,
  seasonal_indices = '{"january":0.6,"february":0.65,"march":0.85,"april":1.15,"may":1.45,"june":1.33,"july":1.46,"august":1.46,"september":1.4,"october":1.46,"november":0.9,"december":0.75}'::jsonb,
  updated_at = NOW()
WHERE locality = 'Ir-Rabat, Għawdex';


UPDATE nso_locality_data SET
  locality_type = 'residential',
  airbnb_capacity = 254,
  hotel_capacity = 249,
  total_tourist_capacity = 503,
  annual_avg_tourists = 367,
  peak_month = 'july',
  low_month = 'january',
  monthly_tourists = '{"january":196,"february":213,"march":278,"april":376,"may":474,"june":435,"july":478,"august":478,"september":458,"october":478,"november":294,"december":245}'::jsonb,
  seasonal_indices = '{"january":0.6,"february":0.65,"march":0.85,"april":1.15,"may":1.45,"june":1.33,"july":1.46,"august":1.46,"september":1.4,"october":1.46,"november":0.9,"december":0.75}'::jsonb,
  updated_at = NOW()
WHERE locality = 'Birżebbuġa';


UPDATE nso_locality_data SET
  locality_type = 'residential',
  airbnb_capacity = 425,
  hotel_capacity = 77,
  total_tourist_capacity = 502,
  annual_avg_tourists = 366,
  peak_month = 'july',
  low_month = 'january',
  monthly_tourists = '{"january":196,"february":212,"march":277,"april":375,"may":473,"june":434,"july":477,"august":477,"september":457,"october":477,"november":294,"december":245}'::jsonb,
  seasonal_indices = '{"january":0.6,"february":0.65,"march":0.85,"april":1.15,"may":1.45,"june":1.33,"july":1.46,"august":1.46,"september":1.4,"october":1.46,"november":0.9,"december":0.75}'::jsonb,
  updated_at = NOW()
WHERE locality = 'Għajnsielem and Comino';


UPDATE nso_locality_data SET
  locality_type = 'residential',
  airbnb_capacity = 247,
  hotel_capacity = 242,
  total_tourist_capacity = 489,
  annual_avg_tourists = 357,
  peak_month = 'july',
  low_month = 'january',
  monthly_tourists = '{"january":191,"february":207,"march":270,"april":366,"may":461,"june":423,"july":465,"august":465,"september":445,"october":465,"november":286,"december":238}'::jsonb,
  seasonal_indices = '{"january":0.6,"february":0.65,"march":0.85,"april":1.15,"may":1.45,"june":1.33,"july":1.46,"august":1.46,"september":1.4,"october":1.46,"november":0.9,"december":0.75}'::jsonb,
  updated_at = NOW()
WHERE locality = 'Ħal Qormi';


UPDATE nso_locality_data SET
  locality_type = 'residential',
  airbnb_capacity = 232,
  hotel_capacity = 228,
  total_tourist_capacity = 460,
  annual_avg_tourists = 336,
  peak_month = 'july',
  low_month = 'january',
  monthly_tourists = '{"january":179,"february":194,"march":254,"april":344,"may":434,"june":398,"july":437,"august":437,"september":419,"october":437,"november":269,"december":224}'::jsonb,
  seasonal_indices = '{"january":0.6,"february":0.65,"march":0.85,"april":1.15,"may":1.45,"june":1.33,"july":1.46,"august":1.46,"september":1.4,"october":1.46,"november":0.9,"december":0.75}'::jsonb,
  updated_at = NOW()
WHERE locality = 'Ħaż-Żebbuġ';


UPDATE nso_locality_data SET
  locality_type = 'residential',
  airbnb_capacity = 230,
  hotel_capacity = 226,
  total_tourist_capacity = 456,
  annual_avg_tourists = 333,
  peak_month = 'july',
  low_month = 'january',
  monthly_tourists = '{"january":178,"february":193,"march":252,"april":341,"may":430,"june":394,"july":433,"august":433,"september":415,"october":433,"november":267,"december":222}'::jsonb,
  seasonal_indices = '{"january":0.6,"february":0.65,"march":0.85,"april":1.15,"may":1.45,"june":1.33,"july":1.46,"august":1.46,"september":1.4,"october":1.46,"november":0.9,"december":0.75}'::jsonb,
  updated_at = NOW()
WHERE locality = 'In-Naxxar';


UPDATE nso_locality_data SET
  locality_type = 'residential',
  airbnb_capacity = 213,
  hotel_capacity = 209,
  total_tourist_capacity = 422,
  annual_avg_tourists = 308,
  peak_month = 'july',
  low_month = 'january',
  monthly_tourists = '{"january":165,"february":178,"march":233,"april":315,"may":398,"june":365,"july":401,"august":401,"september":384,"october":401,"november":247,"december":206}'::jsonb,
  seasonal_indices = '{"january":0.6,"february":0.65,"march":0.85,"april":1.15,"may":1.45,"june":1.33,"july":1.46,"august":1.46,"september":1.4,"october":1.46,"november":0.9,"december":0.75}'::jsonb,
  updated_at = NOW()
WHERE locality = 'Il-Fgura';


UPDATE nso_locality_data SET
  locality_type = 'residential',
  airbnb_capacity = 209,
  hotel_capacity = 205,
  total_tourist_capacity = 414,
  annual_avg_tourists = 302,
  peak_month = 'july',
  low_month = 'january',
  monthly_tourists = '{"january":161,"february":175,"march":229,"april":309,"may":390,"june":358,"july":393,"august":393,"september":377,"october":393,"november":242,"december":202}'::jsonb,
  seasonal_indices = '{"january":0.6,"february":0.65,"march":0.85,"april":1.15,"may":1.45,"june":1.33,"july":1.46,"august":1.46,"september":1.4,"october":1.46,"november":0.9,"december":0.75}'::jsonb,
  updated_at = NOW()
WHERE locality = 'Iż-Żejtun';


UPDATE nso_locality_data SET
  locality_type = 'residential',
  airbnb_capacity = 350,
  hotel_capacity = 63,
  total_tourist_capacity = 413,
  annual_avg_tourists = 301,
  peak_month = 'july',
  low_month = 'january',
  monthly_tourists = '{"january":161,"february":174,"march":228,"april":309,"may":389,"june":357,"july":392,"august":392,"september":376,"october":392,"november":242,"december":201}'::jsonb,
  seasonal_indices = '{"january":0.6,"february":0.65,"march":0.85,"april":1.15,"may":1.45,"june":1.33,"july":1.46,"august":1.46,"september":1.4,"october":1.46,"november":0.9,"december":0.75}'::jsonb,
  updated_at = NOW()
WHERE locality = 'Ta'' Kerċem';


UPDATE nso_locality_data SET
  locality_type = 'city_center',
  airbnb_capacity = 207,
  hotel_capacity = 203,
  total_tourist_capacity = 410,
  annual_avg_tourists = 310,
  peak_month = 'june',
  low_month = 'january',
  monthly_tourists = '{"january":176,"february":191,"march":227,"april":306,"may":386,"june":390,"july":390,"august":390,"september":390,"october":390,"november":264,"december":220}'::jsonb,
  seasonal_indices = '{"january":0.66,"february":0.72,"march":0.85,"april":1.15,"may":1.45,"june":1.46,"july":1.46,"august":1.46,"september":1.46,"october":1.46,"november":0.99,"december":0.83}'::jsonb,
  updated_at = NOW()
WHERE locality = 'L-Isla';


UPDATE nso_locality_data SET
  locality_type = 'residential',
  airbnb_capacity = 205,
  hotel_capacity = 201,
  total_tourist_capacity = 406,
  annual_avg_tourists = 296,
  peak_month = 'july',
  low_month = 'january',
  monthly_tourists = '{"january":158,"february":172,"march":224,"april":303,"may":383,"june":351,"july":386,"august":386,"september":369,"october":386,"november":238,"december":198}'::jsonb,
  seasonal_indices = '{"january":0.6,"february":0.65,"march":0.85,"april":1.15,"may":1.45,"june":1.33,"july":1.46,"august":1.46,"september":1.4,"october":1.46,"november":0.9,"december":0.75}'::jsonb,
  updated_at = NOW()
WHERE locality = 'Birkirkara';


UPDATE nso_locality_data SET
  locality_type = 'residential',
  airbnb_capacity = 342,
  hotel_capacity = 62,
  total_tourist_capacity = 404,
  annual_avg_tourists = 295,
  peak_month = 'july',
  low_month = 'january',
  monthly_tourists = '{"january":158,"february":171,"march":223,"april":302,"may":381,"june":349,"july":384,"august":384,"september":368,"october":384,"november":236,"december":197}'::jsonb,
  seasonal_indices = '{"january":0.6,"february":0.65,"march":0.85,"april":1.15,"may":1.45,"june":1.33,"july":1.46,"august":1.46,"september":1.4,"october":1.46,"november":0.9,"december":0.75}'::jsonb,
  updated_at = NOW()
WHERE locality = 'Ix-Xewkija';


UPDATE nso_locality_data SET
  locality_type = 'residential',
  airbnb_capacity = 204,
  hotel_capacity = 200,
  total_tourist_capacity = 404,
  annual_avg_tourists = 295,
  peak_month = 'july',
  low_month = 'january',
  monthly_tourists = '{"january":158,"february":171,"march":223,"april":302,"may":381,"june":349,"july":384,"august":384,"september":368,"october":384,"november":236,"december":197}'::jsonb,
  seasonal_indices = '{"january":0.6,"february":0.65,"march":0.85,"april":1.15,"may":1.45,"june":1.33,"july":1.46,"august":1.46,"september":1.4,"october":1.46,"november":0.9,"december":0.75}'::jsonb,
  updated_at = NOW()
WHERE locality = 'Pembroke';


UPDATE nso_locality_data SET
  locality_type = 'residential',
  airbnb_capacity = 177,
  hotel_capacity = 174,
  total_tourist_capacity = 351,
  annual_avg_tourists = 256,
  peak_month = 'july',
  low_month = 'january',
  monthly_tourists = '{"january":137,"february":148,"march":194,"april":262,"may":331,"june":303,"july":333,"august":333,"september":319,"october":333,"november":205,"december":171}'::jsonb,
  seasonal_indices = '{"january":0.6,"february":0.65,"march":0.85,"april":1.15,"may":1.45,"june":1.33,"july":1.46,"august":1.46,"september":1.4,"october":1.46,"november":0.9,"december":0.75}'::jsonb,
  updated_at = NOW()
WHERE locality = 'Ħal Għaxaq';


UPDATE nso_locality_data SET
  locality_type = 'residential',
  airbnb_capacity = 173,
  hotel_capacity = 170,
  total_tourist_capacity = 343,
  annual_avg_tourists = 250,
  peak_month = 'july',
  low_month = 'january',
  monthly_tourists = '{"january":134,"february":145,"march":190,"april":256,"may":323,"june":297,"july":326,"august":326,"september":312,"october":326,"november":201,"december":167}'::jsonb,
  seasonal_indices = '{"january":0.6,"february":0.65,"march":0.85,"april":1.15,"may":1.45,"june":1.33,"july":1.46,"august":1.46,"september":1.4,"october":1.46,"november":0.9,"december":0.75}'::jsonb,
  updated_at = NOW()
WHERE locality = 'Santa Venera';


UPDATE nso_locality_data SET
  locality_type = 'residential',
  airbnb_capacity = 171,
  hotel_capacity = 168,
  total_tourist_capacity = 339,
  annual_avg_tourists = 247,
  peak_month = 'july',
  low_month = 'january',
  monthly_tourists = '{"january":132,"february":143,"march":187,"april":253,"may":320,"june":293,"july":322,"august":322,"september":308,"october":322,"november":198,"december":165}'::jsonb,
  seasonal_indices = '{"january":0.6,"february":0.65,"march":0.85,"april":1.15,"may":1.45,"june":1.33,"july":1.46,"august":1.46,"september":1.4,"october":1.46,"november":0.9,"december":0.75}'::jsonb,
  updated_at = NOW()
WHERE locality = 'Ħal Luqa';


UPDATE nso_locality_data SET
  locality_type = 'residential',
  airbnb_capacity = 275,
  hotel_capacity = 50,
  total_tourist_capacity = 325,
  annual_avg_tourists = 237,
  peak_month = 'july',
  low_month = 'january',
  monthly_tourists = '{"january":127,"february":137,"march":180,"april":243,"may":306,"june":281,"july":309,"august":309,"september":296,"october":309,"november":190,"december":158}'::jsonb,
  seasonal_indices = '{"january":0.6,"february":0.65,"march":0.85,"april":1.15,"may":1.45,"june":1.33,"july":1.46,"august":1.46,"september":1.4,"october":1.46,"november":0.9,"december":0.75}'::jsonb,
  updated_at = NOW()
WHERE locality = 'Ta'' Sannat';


UPDATE nso_locality_data SET
  locality_type = 'residential',
  airbnb_capacity = 143,
  hotel_capacity = 140,
  total_tourist_capacity = 283,
  annual_avg_tourists = 207,
  peak_month = 'july',
  low_month = 'january',
  monthly_tourists = '{"january":110,"february":120,"march":156,"april":212,"may":267,"june":245,"july":269,"august":269,"september":258,"october":269,"november":166,"december":138}'::jsonb,
  seasonal_indices = '{"january":0.6,"february":0.65,"march":0.85,"april":1.15,"may":1.45,"june":1.33,"july":1.46,"august":1.46,"september":1.4,"october":1.46,"november":0.9,"december":0.75}'::jsonb,
  updated_at = NOW()
WHERE locality = 'Ħaż-Żabbar';


UPDATE nso_locality_data SET
  locality_type = 'residential',
  airbnb_capacity = 136,
  hotel_capacity = 134,
  total_tourist_capacity = 270,
  annual_avg_tourists = 197,
  peak_month = 'july',
  low_month = 'january',
  monthly_tourists = '{"january":105,"february":114,"march":149,"april":202,"may":254,"june":233,"july":257,"august":257,"september":246,"october":257,"november":158,"december":132}'::jsonb,
  seasonal_indices = '{"january":0.6,"february":0.65,"march":0.85,"april":1.15,"may":1.45,"june":1.33,"july":1.46,"august":1.46,"september":1.4,"october":1.46,"november":0.9,"december":0.75}'::jsonb,
  updated_at = NOW()
WHERE locality = 'Ħal Tarxien';


UPDATE nso_locality_data SET
  locality_type = 'residential',
  airbnb_capacity = 135,
  hotel_capacity = 133,
  total_tourist_capacity = 268,
  annual_avg_tourists = 196,
  peak_month = 'july',
  low_month = 'january',
  monthly_tourists = '{"january":105,"february":113,"march":148,"april":200,"may":253,"june":232,"july":255,"august":255,"september":244,"october":255,"november":157,"december":131}'::jsonb,
  seasonal_indices = '{"january":0.6,"february":0.65,"march":0.85,"april":1.15,"may":1.45,"june":1.33,"july":1.46,"august":1.46,"september":1.4,"october":1.46,"november":0.9,"december":0.75}'::jsonb,
  updated_at = NOW()
WHERE locality = 'Ix-Xgħajra';


UPDATE nso_locality_data SET
  locality_type = 'residential',
  airbnb_capacity = 118,
  hotel_capacity = 116,
  total_tourist_capacity = 234,
  annual_avg_tourists = 171,
  peak_month = 'july',
  low_month = 'january',
  monthly_tourists = '{"january":91,"february":99,"march":129,"april":175,"may":221,"june":202,"july":222,"august":222,"september":213,"october":222,"november":137,"december":114}'::jsonb,
  seasonal_indices = '{"january":0.6,"february":0.65,"march":0.85,"april":1.15,"may":1.45,"june":1.33,"july":1.46,"august":1.46,"september":1.4,"october":1.46,"november":0.9,"december":0.75}'::jsonb,
  updated_at = NOW()
WHERE locality = 'Iż-Żurrieq';


UPDATE nso_locality_data SET
  locality_type = 'residential',
  airbnb_capacity = 112,
  hotel_capacity = 110,
  total_tourist_capacity = 222,
  annual_avg_tourists = 162,
  peak_month = 'july',
  low_month = 'january',
  monthly_tourists = '{"january":87,"february":94,"march":123,"april":166,"may":209,"june":192,"july":211,"august":211,"september":202,"october":211,"november":130,"december":108}'::jsonb,
  seasonal_indices = '{"january":0.6,"february":0.65,"march":0.85,"april":1.15,"may":1.45,"june":1.33,"july":1.46,"august":1.46,"september":1.4,"october":1.46,"november":0.9,"december":0.75}'::jsonb,
  updated_at = NOW()
WHERE locality = 'Il-Kalkara';


UPDATE nso_locality_data SET
  locality_type = 'residential',
  airbnb_capacity = 109,
  hotel_capacity = 107,
  total_tourist_capacity = 216,
  annual_avg_tourists = 157,
  peak_month = 'july',
  low_month = 'january',
  monthly_tourists = '{"january":84,"february":91,"march":119,"april":161,"may":204,"june":187,"july":205,"august":205,"september":197,"october":205,"november":126,"december":105}'::jsonb,
  seasonal_indices = '{"january":0.6,"february":0.65,"march":0.85,"april":1.15,"may":1.45,"june":1.33,"july":1.46,"august":1.46,"september":1.4,"october":1.46,"november":0.9,"december":0.75}'::jsonb,
  updated_at = NOW()
WHERE locality = 'L-Imdina';


UPDATE nso_locality_data SET
  locality_type = 'residential',
  airbnb_capacity = 101,
  hotel_capacity = 99,
  total_tourist_capacity = 200,
  annual_avg_tourists = 146,
  peak_month = 'july',
  low_month = 'january',
  monthly_tourists = '{"january":78,"february":85,"march":111,"april":150,"may":189,"june":173,"july":190,"august":190,"september":182,"october":190,"november":117,"december":98}'::jsonb,
  seasonal_indices = '{"january":0.6,"february":0.65,"march":0.85,"april":1.15,"may":1.45,"june":1.33,"july":1.46,"august":1.46,"september":1.4,"october":1.46,"november":0.9,"december":0.75}'::jsonb,
  updated_at = NOW()
WHERE locality = 'Il-Gudja';


UPDATE nso_locality_data SET
  locality_type = 'residential',
  airbnb_capacity = 100,
  hotel_capacity = 98,
  total_tourist_capacity = 198,
  annual_avg_tourists = 144,
  peak_month = 'july',
  low_month = 'january',
  monthly_tourists = '{"january":77,"february":84,"march":109,"april":148,"may":187,"june":171,"july":188,"august":188,"september":180,"october":188,"november":116,"december":97}'::jsonb,
  seasonal_indices = '{"january":0.6,"february":0.65,"march":0.85,"april":1.15,"may":1.45,"june":1.33,"july":1.46,"august":1.46,"september":1.4,"october":1.46,"november":0.9,"december":0.75}'::jsonb,
  updated_at = NOW()
WHERE locality = 'Ħal Safi';


UPDATE nso_locality_data SET
  locality_type = 'residential',
  airbnb_capacity = 96,
  hotel_capacity = 94,
  total_tourist_capacity = 190,
  annual_avg_tourists = 139,
  peak_month = 'july',
  low_month = 'january',
  monthly_tourists = '{"january":74,"february":80,"march":105,"april":142,"may":179,"june":164,"july":181,"august":181,"september":173,"october":181,"november":111,"december":93}'::jsonb,
  seasonal_indices = '{"january":0.6,"february":0.65,"march":0.85,"april":1.15,"may":1.45,"june":1.33,"july":1.47,"august":1.47,"september":1.4,"october":1.47,"november":0.9,"december":0.75}'::jsonb,
  updated_at = NOW()
WHERE locality = 'Ħal Lija';


UPDATE nso_locality_data SET
  locality_type = 'residential',
  airbnb_capacity = 78,
  hotel_capacity = 77,
  total_tourist_capacity = 155,
  annual_avg_tourists = 113,
  peak_month = 'july',
  low_month = 'january',
  monthly_tourists = '{"january":60,"february":65,"march":86,"april":116,"may":146,"june":134,"july":147,"august":147,"september":141,"october":147,"november":91,"december":76}'::jsonb,
  seasonal_indices = '{"january":0.6,"february":0.65,"march":0.85,"april":1.15,"may":1.45,"june":1.33,"july":1.46,"august":1.46,"september":1.4,"october":1.46,"november":0.9,"december":0.75}'::jsonb,
  updated_at = NOW()
WHERE locality = 'Is-Siġġiewi';


UPDATE nso_locality_data SET
  locality_type = 'residential',
  airbnb_capacity = 128,
  hotel_capacity = 23,
  total_tourist_capacity = 151,
  annual_avg_tourists = 110,
  peak_month = 'july',
  low_month = 'january',
  monthly_tourists = '{"january":59,"february":64,"march":83,"april":113,"may":142,"june":131,"july":143,"august":143,"september":137,"october":143,"november":88,"december":74}'::jsonb,
  seasonal_indices = '{"january":0.6,"february":0.65,"march":0.85,"april":1.15,"may":1.45,"june":1.33,"july":1.46,"august":1.46,"september":1.4,"october":1.46,"november":0.9,"december":0.75}'::jsonb,
  updated_at = NOW()
WHERE locality = 'Il-Fontana';


UPDATE nso_locality_data SET
  locality_type = 'residential',
  airbnb_capacity = 72,
  hotel_capacity = 71,
  total_tourist_capacity = 143,
  annual_avg_tourists = 104,
  peak_month = 'july',
  low_month = 'january',
  monthly_tourists = '{"january":56,"february":60,"march":79,"april":107,"may":135,"june":124,"july":136,"august":136,"september":130,"october":136,"november":84,"december":70}'::jsonb,
  seasonal_indices = '{"january":0.6,"february":0.65,"march":0.85,"april":1.15,"may":1.45,"june":1.33,"july":1.46,"august":1.46,"september":1.4,"october":1.46,"november":0.9,"december":0.75}'::jsonb,
  updated_at = NOW()
WHERE locality = 'Il-Qrendi';


UPDATE nso_locality_data SET
  locality_type = 'residential',
  airbnb_capacity = 71,
  hotel_capacity = 70,
  total_tourist_capacity = 141,
  annual_avg_tourists = 103,
  peak_month = 'july',
  low_month = 'january',
  monthly_tourists = '{"january":55,"february":60,"march":78,"april":105,"may":133,"june":122,"july":134,"august":134,"september":128,"october":134,"november":82,"december":69}'::jsonb,
  seasonal_indices = '{"january":0.6,"february":0.65,"march":0.85,"april":1.15,"may":1.45,"june":1.33,"july":1.46,"august":1.46,"september":1.4,"october":1.46,"november":0.89,"december":0.75}'::jsonb,
  updated_at = NOW()
WHERE locality = 'Ħal Balzan';


UPDATE nso_locality_data SET
  locality_type = 'residential',
  airbnb_capacity = 65,
  hotel_capacity = 64,
  total_tourist_capacity = 129,
  annual_avg_tourists = 94,
  peak_month = 'july',
  low_month = 'january',
  monthly_tourists = '{"january":50,"february":55,"march":71,"april":96,"may":122,"june":112,"july":123,"august":123,"september":117,"october":123,"november":75,"december":63}'::jsonb,
  seasonal_indices = '{"january":0.6,"february":0.66,"march":0.85,"april":1.14,"may":1.45,"june":1.34,"july":1.47,"august":1.47,"september":1.4,"october":1.47,"november":0.89,"december":0.75}'::jsonb,
  updated_at = NOW()
WHERE locality = 'Ħad-Dingli';


UPDATE nso_locality_data SET
  locality_type = 'residential',
  airbnb_capacity = 56,
  hotel_capacity = 55,
  total_tourist_capacity = 111,
  annual_avg_tourists = 81,
  peak_month = 'may',
  low_month = 'january',
  monthly_tourists = '{"january":43,"february":47,"march":61,"april":83,"may":105,"june":96,"july":105,"august":105,"september":101,"october":105,"november":65,"december":54}'::jsonb,
  seasonal_indices = '{"january":0.6,"february":0.65,"march":0.85,"april":1.15,"may":1.46,"june":1.33,"july":1.46,"august":1.46,"september":1.4,"october":1.46,"november":0.9,"december":0.75}'::jsonb,
  updated_at = NOW()
WHERE locality = 'Raħal Ġdid';


UPDATE nso_locality_data SET
  locality_type = 'residential',
  airbnb_capacity = 47,
  hotel_capacity = 46,
  total_tourist_capacity = 93,
  annual_avg_tourists = 68,
  peak_month = 'may',
  low_month = 'january',
  monthly_tourists = '{"january":36,"february":39,"march":51,"april":70,"may":88,"june":80,"july":88,"august":88,"september":85,"october":88,"november":54,"december":45}'::jsonb,
  seasonal_indices = '{"january":0.6,"february":0.65,"march":0.84,"april":1.16,"may":1.46,"june":1.32,"july":1.46,"august":1.46,"september":1.41,"october":1.46,"november":0.89,"december":0.74}'::jsonb,
  updated_at = NOW()
WHERE locality = 'L-Iklin';


UPDATE nso_locality_data SET
  locality_type = 'residential',
  airbnb_capacity = 39,
  hotel_capacity = 38,
  total_tourist_capacity = 77,
  annual_avg_tourists = 56,
  peak_month = 'may',
  low_month = 'january',
  monthly_tourists = '{"january":30,"february":33,"march":43,"april":58,"may":73,"june":67,"july":73,"august":73,"september":70,"october":73,"november":45,"december":38}'::jsonb,
  seasonal_indices = '{"january":0.6,"february":0.66,"march":0.86,"april":1.16,"may":1.46,"june":1.34,"july":1.46,"august":1.46,"september":1.4,"october":1.46,"november":0.9,"december":0.76}'::jsonb,
  updated_at = NOW()
WHERE locality = 'Ħ''Attard';


UPDATE nso_locality_data SET
  locality_type = 'residential',
  airbnb_capacity = 33,
  hotel_capacity = 32,
  total_tourist_capacity = 65,
  annual_avg_tourists = 47,
  peak_month = 'july',
  low_month = 'january',
  monthly_tourists = '{"january":25,"february":27,"march":36,"april":49,"may":61,"june":56,"july":62,"august":62,"september":59,"october":62,"november":38,"december":32}'::jsonb,
  seasonal_indices = '{"january":0.59,"february":0.64,"march":0.85,"april":1.16,"may":1.44,"june":1.33,"july":1.47,"august":1.47,"september":1.4,"october":1.47,"november":0.9,"december":0.76}'::jsonb,
  updated_at = NOW()
WHERE locality = 'L-Imtarfa';


UPDATE nso_locality_data SET
  locality_type = 'residential',
  airbnb_capacity = 33,
  hotel_capacity = 32,
  total_tourist_capacity = 65,
  annual_avg_tourists = 47,
  peak_month = 'july',
  low_month = 'january',
  monthly_tourists = '{"january":25,"february":27,"march":36,"april":49,"may":61,"june":56,"july":62,"august":62,"september":59,"october":62,"november":38,"december":32}'::jsonb,
  seasonal_indices = '{"january":0.59,"february":0.64,"march":0.85,"april":1.16,"may":1.44,"june":1.33,"july":1.47,"august":1.47,"september":1.4,"october":1.47,"november":0.9,"december":0.76}'::jsonb,
  updated_at = NOW()
WHERE locality = 'Ħal Kirkop';


UPDATE nso_locality_data SET
  locality_type = 'residential',
  airbnb_capacity = 18,
  hotel_capacity = 18,
  total_tourist_capacity = 36,
  annual_avg_tourists = 26,
  peak_month = 'may',
  low_month = 'january',
  monthly_tourists = '{"january":14,"february":15,"march":20,"april":27,"may":34,"june":31,"july":34,"august":34,"september":33,"october":34,"november":21,"december":18}'::jsonb,
  seasonal_indices = '{"january":0.6,"february":0.64,"march":0.85,"april":1.15,"may":1.45,"june":1.32,"july":1.45,"august":1.45,"september":1.41,"october":1.45,"november":0.9,"december":0.77}'::jsonb,
  updated_at = NOW()
WHERE locality = 'L-Imqabba';


UPDATE nso_locality_data SET
  locality_type = 'residential',
  airbnb_capacity = 16,
  hotel_capacity = 16,
  total_tourist_capacity = 32,
  annual_avg_tourists = 23,
  peak_month = 'may',
  low_month = 'january',
  monthly_tourists = '{"january":12,"february":14,"march":18,"april":24,"may":30,"june":28,"july":30,"august":30,"september":29,"october":30,"november":19,"december":16}'::jsonb,
  seasonal_indices = '{"january":0.58,"february":0.67,"march":0.87,"april":1.15,"may":1.44,"june":1.35,"july":1.44,"august":1.44,"september":1.39,"october":1.44,"november":0.91,"december":0.77}'::jsonb,
  updated_at = NOW()
WHERE locality = 'Santa Luċija';


UPDATE nso_locality_data SET
  locality_type = 'residential',
  airbnb_capacity = 8,
  hotel_capacity = 8,
  total_tourist_capacity = 16,
  annual_avg_tourists = 12,
  peak_month = 'may',
  low_month = 'january',
  monthly_tourists = '{"january":6,"february":7,"march":9,"april":12,"may":15,"june":14,"july":15,"august":15,"september":15,"october":15,"november":9,"december":8}'::jsonb,
  seasonal_indices = '{"january":0.58,"february":0.67,"march":0.87,"april":1.15,"may":1.44,"june":1.35,"july":1.44,"august":1.44,"september":1.44,"october":1.44,"november":0.87,"december":0.77}'::jsonb,
  updated_at = NOW()
WHERE locality = 'Il-Marsa';

COMMIT;
