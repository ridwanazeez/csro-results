import {
  AG,
  AI,
  BB,
  BM,
  BS,
  BZ,
  CA,
  CU,
  DK,
  DM,
  GD,
  GY,
  HT,
  JM,
  KN,
  KY,
  LC,
  MS,
  SR,
  TC,
  TT,
  US,
  VC,
  VG,
  ZA
} from 'country-flag-icons/string/3x2'

// Countries an admin can pick. Assetto Corsa stores the 3-letter code.
export const NATIONS = [
  { code: 'AIA', name: 'Anguilla', flag: AI },
  { code: 'ATG', name: 'Antigua and Barbuda', flag: AG },
  { code: 'BHS', name: 'Bahamas', flag: BS },
  { code: 'BRB', name: 'Barbados', flag: BB },
  { code: 'BLZ', name: 'Belize', flag: BZ },
  { code: 'BMU', name: 'Bermuda', flag: BM },
  { code: 'VGB', name: 'British Virgin Islands', flag: VG },
  { code: 'CAN', name: 'Canada', flag: CA },
  { code: 'CYM', name: 'Cayman Islands', flag: KY },
  { code: 'CUB', name: 'Cuba', flag: CU },
  { code: 'DNK', name: 'Denmark', flag: DK },
  { code: 'DMA', name: 'Dominica', flag: DM },
  { code: 'GRD', name: 'Grenada', flag: GD },
  { code: 'GUY', name: 'Guyana', flag: GY },
  { code: 'HTI', name: 'Haiti', flag: HT },
  { code: 'JAM', name: 'Jamaica', flag: JM },
  { code: 'MSR', name: 'Montserrat', flag: MS },
  { code: 'LCA', name: 'Saint Lucia', flag: LC },
  { code: 'ZAF', name: 'South Africa', flag: ZA },
  { code: 'KNA', name: 'St. Kitts and Nevis', flag: KN },
  { code: 'VCT', name: 'St. Vincent and the Grenadines', flag: VC },
  { code: 'SUR', name: 'Suriname', flag: SR },
  { code: 'TTO', name: 'Trinidad & Tobago', flag: TT },
  { code: 'TCA', name: 'Turks and Caicos Islands', flag: TC },
  { code: 'USA', name: 'USA', flag: US }
]

const byCode = Object.fromEntries(NATIONS.map((n) => [n.code, n]))
byCode.SAI = byCode.LCA // seen in older files

export const nation = (code) => byCode[code]
