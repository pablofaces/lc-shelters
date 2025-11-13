/**
 * Locality Name Mapping
 * Maps bus stop locality names to NSO locality names
 */

export const LOCALITY_NAME_MAPPING: Record<string, string> = {
  // Direct matches (no mapping needed)
  'Attard': 'Ħ\'Attard',
  'Balzan': 'Ħal Balzan',
  'Birgu': 'Il-Birgu',
  'Birkirkara': 'Birkirkara',
  'Birzebbuga': 'Birżebbuġa',
  'Bormla': 'Bormla',
  'Dingli': 'Ħad-Dingli',
  'Fgura': 'Fgura',
  'Floriana': 'Il-Furjana',
  'Fontana': 'Fontana',
  'Ghajnsielem': 'Għajnsielem',
  'Gharb': 'Għarb',
  'Gharghur': 'Ħal Għargħur',
  'Ghasri': 'Għasri',
  'Ghaxaq': 'Ħal Għaxaq',
  'Gudja': 'Ħal Gudja',
  'Gzira': 'Il-Gżira',
  'Hamrun': 'Ħamrun',
  'Iklin': 'L-Iklin',
  'Kalkara': 'Kalkara',
  'Kercem': 'Kerċem',
  'Kirkop': 'Ħal Kirkop',
  'Lija': 'Ħal Lija',
  'Luqa': 'Ħal Luqa',
  'Marsa': 'Il-Marsa',
  'Marsaskala': 'Marsaskala',
  'Marsaxlokk': 'Marsaxlokk',
  'Mdina': 'L-Imdina',
  'Mellieha': 'Il-Mellieħa',
  'Mgarr': 'L-Imġarr',
  'Mosta': 'Il-Mosta',
  'Mqabba': 'L-Imqabba',
  'Msida': 'L-Imsida',
  'Mtarfa': 'Mtarfa',
  'Munxar': 'Munxar',
  'Nadur': 'In-Nadur',
  'Naxxar': 'In-Naxxar',
  'Paola': 'Paola',
  'Pembroke': 'Pembroke',
  'Pieta': 'Tal-Pietà',
  'Qala': 'Qala',
  'Qormi': 'Ħal Qormi',
  'Qrendi': 'Ħal Qrendi',
  'Rabat': 'Ir-Rabat',
  'Rabat Gozo': 'Ir-Rabat Għawdex',
  'Safi': 'Ħal Safi',
  'San Giljan': 'San Ġiljan',
  'San Gwann': 'San Ġwann',
  'San Lawrenz': 'San Lawrenz',
  'Sannat': 'Is-Sannat',
  'Santa Lucija': 'Santa Luċija',
  'Santa Venera': 'Santa Venera',
  'Siggiewi': 'Siġġiewi',
  'Sliema': 'Tas-Sliema',
  'Swieqi': 'Is-Swieqi',
  'Tarxien': 'Ħal Tarxien',
  'Valletta': 'Il-Belt Valletta',
  'Victoria': 'Ir-Rabat Għawdex',
  'Xaghra': 'Ix-Xagħra',
  'Xewkija': 'Ix-Xewkija',
  'Xghajra': 'Ix-Xgħajra',
  'Zabbar': 'Ħaż-Żabbar',
  'Zebbug': 'Ħaż-Żebbuġ',
  'Zebbug Gozo': 'Iż-Żebbuġ Għawdex',
  'Zejtun': 'Iż-Żejtun',
  'Zurrieq': 'Iż-Żurrieq',
};

/**
 * Map bus stop locality name to NSO locality name
 */
export function mapLocalityName(busStopLocality: string): string {
  return LOCALITY_NAME_MAPPING[busStopLocality] || busStopLocality;
}

/**
 * Reverse mapping: NSO to bus stop locality
 */
export const NSO_TO_BUS_STOP_MAPPING: Record<string, string> = Object.fromEntries(
  Object.entries(LOCALITY_NAME_MAPPING).map(([busStop, nso]) => [nso, busStop])
);

/**
 * Map NSO locality name to bus stop locality name
 */
export function mapNSOLocalityName(nsoLocality: string): string {
  return NSO_TO_BUS_STOP_MAPPING[nsoLocality] || nsoLocality;
}

/**
 * Check if a locality name needs mapping
 */
export function needsMapping(locality: string): boolean {
  return locality in LOCALITY_NAME_MAPPING;
}

/**
 * Get all supported localities
 */
export function getSupportedLocalities(): string[] {
  return Object.keys(LOCALITY_NAME_MAPPING);
}
