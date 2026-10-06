import {
  Sun,
  Droplets,
  Shield,
  Zap,
  Sparkles,
  Hospital,
  Hotel,
  GraduationCap,
  Factory,
  Trees,
  Building2,
  Landmark,
  type LucideIcon,
} from 'lucide-react'

/* ============================================================
   BRAND CONSTANTS
   ============================================================ */

export const BRAND = {
  name: 'Renewable Energies',
  tagline: 'Solar & Water Systems',
  phoneDisplay: '+91 94400 12345',
  phoneHref: 'tel:+919440012345',
  whatsappHref: 'https://wa.me/919440012345',
  serviceArea: 'AP & Telangana',
} as const

/* ============================================================
   REVIEWS
   ============================================================ */

export interface ReviewItem {
  id: string
  customer_name: string
  rating: number
  review_text: string
  created_at: string
  is_visible: boolean
}

export const INITIAL_REVIEWS: ReviewItem[] = [
  {
    id: '1',
    customer_name: 'Dr. K. Srinivasulu',
    rating: 5,
    review_text:
      'Installed 5kW rooftop solar for our clinic. Electricity bill dropped from ₹14,200 to barely ₹950. Technician arrived on time and completed net-metering synchronization smoothly.',
    created_at: '2026-09-28T10:00:00Z',
    is_visible: true,
  },
  {
    id: '2',
    customer_name: 'M. Raghunath Reddy',
    rating: 5,
    review_text:
      'Our borewell water was severely hard, destroying our bathroom fittings. The ORG 100L automatic softener resolved it completely. Zero limescale on fittings now.',
    created_at: '2026-09-22T14:30:00Z',
    is_visible: true,
  },
  {
    id: '3',
    customer_name: 'Priya Narayanan',
    rating: 5,
    review_text:
      'Pentair commercial RO unit installed for our office. Pure taste, TDS is perfectly balanced, and the technician explained filter maintenance clearly.',
    created_at: '2026-09-15T09:15:00Z',
    is_visible: true,
  },
  {
    id: '4',
    customer_name: 'Vikramaditya Rao',
    rating: 5,
    review_text:
      'Automatic pump control panel works like a charm. Voltage fluctuations used to burn our motor. Since installation, zero burnt coils and no dry-run issues.',
    created_at: '2026-09-10T16:45:00Z',
    is_visible: true,
  },
]

/* ============================================================
   SOLAR CALCULATOR TIERS
   ============================================================ */

export interface SolarTier {
  id: string
  label: string
  range: string
  systemSize: string
  subsidy: number
  oldBill: string
  newBill: string
  fiveYearSavings: string
  unitsPerMonth: string
  badge?: string
}

export const SOLAR_CALCULATOR_TIERS: SolarTier[] = [
  {
    id: 'tier-1',
    label: '₹1,500 – ₹2,500',
    range: 'Small Home / 1–2 BHK',
    systemSize: '2 kW Rooftop Solar',
    subsidy: 60000,
    oldBill: '₹2,000',
    newBill: '₹80 – ₹120',
    fiveYearSavings: '₹1,15,000',
    unitsPerMonth: '~240 units/mo',
  },
  {
    id: 'tier-2',
    label: '₹2,500 – ₹5,000',
    range: 'Independent House / 3–4 BHK',
    systemSize: '3 kW Rooftop Solar',
    subsidy: 78000,
    oldBill: '₹3,800',
    newBill: '₹100 – ₹150',
    fiveYearSavings: '₹2,15,000',
    unitsPerMonth: '~360 units/mo',
    badge: 'Most Popular',
  },
  {
    id: 'tier-3',
    label: '₹5,000 – ₹10,000+',
    range: 'Villas, Clinics & Commercial',
    systemSize: '5 kW Rooftop Solar',
    subsidy: 78000,
    oldBill: '₹7,500',
    newBill: '₹250 – ₹400',
    fiveYearSavings: '₹4,30,000',
    unitsPerMonth: '~600 units/mo',
  },
]

/* ============================================================
   BOREWELL WATER DIAGNOSTIC TIERS
   ============================================================ */

export interface WaterDiagnosticTier {
  id: string
  label: string
  tdsRange: string
  hardnessLevel: string
  severityBadge: string
  locationExample: string
  symptoms: string[]
  applianceDamage: string
  recommendedSoftener: string
  vesselSize: string
  resinVolume: string
  saltRegenDays: string
  fiveYearPlumbingSavings: string
  badge?: string
}

export const WATER_DIAGNOSTIC_TIERS: WaterDiagnosticTier[] = [
  {
    id: 'water-moderate',
    label: '350 – 500 PPM',
    tdsRange: '350–500 PPM TDS',
    hardnessLevel: 'Moderate Hardness',
    severityBadge: 'bg-amber-500/20 text-amber-300 ring-amber-400/30',
    locationExample: 'Tirupati Central, Renigunta Urban',
    symptoms: [
      'Chalky white haze on bathroom mirrors & faucets',
      'Soap takes extra lathering effort',
      'Mild hair frizz & dryness post-bath',
    ],
    applianceDamage: 'Geyser heating coil life degraded to ~3.5 years',
    recommendedSoftener: 'ORG 1035 Digital Automatic Softener',
    vesselSize: '10" × 35" Pentair Structural Vessel',
    resinVolume: '28 Litres High-Exchange Cation Resin',
    saltRegenDays: 'Every 30–35 days (Automatic auto-flush)',
    fiveYearPlumbingSavings: '₹65,000+ plumbing & geyser savings',
  },
  {
    id: 'water-hard',
    label: '600 – 850 PPM',
    tdsRange: '600–850 PPM TDS',
    hardnessLevel: 'High Hardness (Rayalaseema Borewells)',
    severityBadge: 'bg-orange-500/20 text-orange-300 ring-orange-400/30',
    locationExample: 'Chandragiri, Karakambadi, Air Bypass, Padmavathi Puram',
    symptoms: [
      'Heavy limescale calcification choking shower nozzles',
      'Accelerated hair fall, dandruff & rough dry skin',
      'Washing machine drum encrustation & stiff fabrics',
    ],
    applianceDamage: 'Geyser coil burns out every 18 months (recurring ₹3,500 repair)',
    recommendedSoftener: 'ORG 1054 Microprocessor Softener',
    vesselSize: '10" × 54" Heavy-Duty Vessel',
    resinVolume: '50 Litres NSF-Certified Cation Resin Bed',
    saltRegenDays: 'Every 20–25 days (Automated brine cycle)',
    fiveYearPlumbingSavings: '₹1,20,000+ saved coils, taps & RO pre-filters',
    badge: 'Most Common in Tirupati',
  },
  {
    id: 'water-severe',
    label: '900 – 1,400+ PPM',
    tdsRange: '900–1,400+ PPM TDS',
    hardnessLevel: 'Severe Groundwater Hardness',
    severityBadge: 'bg-rose-500/20 text-rose-300 ring-rose-400/30',
    locationExample: 'Chittoor Highway, Agricultural Borings & Industrial Corridors',
    symptoms: [
      'Heavy calcium rock formation inside concealed plumbing',
      'Extreme hair fall, itchy skin & 60% soap wastage',
      'Solar water heater copper manifold blocked within 1 year',
    ],
    applianceDamage: 'Frequent concealed pipe leaks & geysers fail within 12–14 months',
    recommendedSoftener: 'ORG 1354 High-Volume Dual-Media Plant',
    vesselSize: '13" × 54" Industrial Grade Pressure Vessel',
    resinVolume: '75–100 Litres Resin + Activated Carbon Bed',
    saltRegenDays: 'Every 14–18 days (Digital volume-based meter)',
    fiveYearPlumbingSavings: '₹2,40,000+ total estate plumbing & boiler protection',
    badge: 'Deep Borewell Grade',
  },
]

/* ============================================================
   SYSTEM ARCHITECTURE SCHEMATIC STEPS
   ============================================================ */

export interface SchematicStep {
  step: string
  title: string
  specs: string
  efficiency: string
  description: string
  tag: string
  color: 'amber' | 'emerald' | 'purple' | 'cyan'
}

export const SYSTEM_SCHEMATIC_STEPS: SchematicStep[] = [
  {
    step: '01',
    title: 'Rooftop PV Harvest',
    specs: 'TOPCon 550W+ Bifacial Modules',
    efficiency: '21.8% Peak Efficiency',
    description:
      'High-yield monocrystalline modules capture direct sunlight plus ground-reflected albedo light, operating efficiently even during Rayalaseema 42°C summer heat.',
    tag: 'Solar Generation',
    color: 'amber',
  },
  {
    step: '02',
    title: 'Smart MPPT & Net-Meter',
    specs: 'APCPDCL Bi-Directional Grid Sync',
    efficiency: '98.6% Inverter Conversion',
    description:
      'Hybrid smart inverter converts DC power instantly. Surplus solar electricity pushes directly into the APCPDCL grid, spinning your consumer meter in reverse.',
    tag: 'Grid Dispatch',
    color: 'emerald',
  },
  {
    step: '03',
    title: 'Heavy-Duty Motor Control',
    specs: 'Submersible Pump Protection Panel',
    efficiency: 'Zero Dry-Run Burnouts',
    description:
      'Microprocessor controller monitors voltage phases and borewell water levels, shielding your 3HP–15HP submersible pump from low-voltage burnout.',
    tag: 'Borewell Drive',
    color: 'purple',
  },
  {
    step: '04',
    title: 'Whole-House Softening',
    specs: 'ORG / Pentair Digital Ion-Exchange',
    efficiency: '100% Limescale Removal',
    description:
      'Automated multi-port valve passes raw groundwater through high-capacity ion-exchange resin, eliminating calcium & magnesium before water enters geysers and taps.',
    tag: 'Water Conditioning',
    color: 'cyan',
  },
]

/* ============================================================
   D2C STORE PRODUCTS
   ============================================================ */

export interface CatalogProduct {
  id: string
  name: string
  brand: string
  category: string
  price: number
  mrp: number
  discount: string
  rating: number
  reviewsCount: number
  badge: string
  highlight: string
  idealFor: string
  specPills: string[]
  emi: string
  inStock: boolean
  features: string[]
  /** Presentational: icon tile treatment for this product */
  icon: LucideIcon
  /** Tailwind gradient stops for the icon tile surface */
  tile: string
  /** Tailwind classes for the icon glyph itself */
  iconColor: string
  /** Small texture accent colour applied via currentColor */
  texture: string
}

export const CATALOG: CatalogProduct[] = [
  {
    id: 'p1',
    name: 'Solar Panel 300W Monocrystalline',
    brand: 'HM',
    category: 'Solar Systems',
    price: 18000,
    mrp: 24000,
    discount: '25% OFF',
    rating: 4.9,
    reviewsCount: 64,
    badge: 'Bestseller',
    highlight: '540W Half-cut cells · 25-Year Warranty',
    idealFor: '🏡 2–3 BHK Independent Rooftops',
    specPills: ['Tier-1 Mono PERC', '25-Yr Panel Warranty', '🛡️ QR Sealed'],
    emi: '₹1,250/mo',
    inStock: true,
    features: [
      'High-efficiency monocrystalline',
      'Subsidized under PM Surya Ghar',
      'Weatherproof IP68 junction',
    ],
    icon: Sun,
    tile: 'from-amber-400 via-orange-400 to-amber-600',
    iconColor: 'text-white',
    texture: 'text-amber-200/50',
  },
  {
    id: 'p2',
    name: 'Industrial Water Softener WS-100',
    brand: 'ORG',
    category: 'Water Softeners',
    price: 28000,
    mrp: 35000,
    discount: '20% OFF',
    rating: 4.8,
    reviewsCount: 42,
    badge: 'Top Rated',
    highlight: '100L Resin Column · Automatic Backwash',
    idealFor: '🚿 Independent Villas & Hard Borewells',
    specPills: ['100L High-Exchange Resin', '5-Yr Valve Warranty', '🛡️ QR Sealed'],
    emi: '₹1,950/mo',
    inStock: true,
    features: [
      'Converts hard borewell water to 0 GPG',
      'Stops hair fall & pipe corrosion',
      'Automatic multi-port valve',
    ],
    icon: Droplets,
    tile: 'from-sky-400 via-cyan-500 to-blue-600',
    iconColor: 'text-white',
    texture: 'text-cyan-100/50',
  },
  {
    id: 'p3',
    name: 'Commercial RO Purifier 75 GPD',
    brand: 'Pentair',
    category: 'RO Purifiers',
    price: 12500,
    mrp: 16000,
    discount: '22% OFF',
    rating: 4.9,
    reviewsCount: 51,
    badge: 'Popular',
    highlight: '98% TDS Rejection · SS 304 Skid',
    idealFor: '🏢 Offices, Clinics & Large Families',
    specPills: ['Dow Filmtec Membrane', 'SS 304 Skid & Tank', '🛡️ QR Sealed'],
    emi: '₹870/mo',
    inStock: true,
    features: [
      'Dow Filmtec high-recovery membrane',
      'Heavy-duty booster pump',
      'Commercial grade filtration',
    ],
    icon: Shield,
    tile: 'from-teal-400 via-emerald-500 to-teal-700',
    iconColor: 'text-white',
    texture: 'text-teal-100/50',
  },
  {
    id: 'p4',
    name: 'Automatic Pump Control Panel CP-5',
    brand: 'HM',
    category: 'Control Panels',
    price: 8500,
    mrp: 11000,
    discount: '23% OFF',
    rating: 4.7,
    reviewsCount: 38,
    badge: 'Essential',
    highlight: 'Dry-Run Sensor · Phase Protection',
    idealFor: '⚡ Agricultural & Overhead Borewell Pumps',
    specPills: ['Dry-Run Cutoff Sensor', 'IP65 Weatherproof Box', '🛡️ QR Sealed'],
    emi: '₹590/mo',
    inStock: true,
    features: [
      'Protects motors from single phasing',
      'Automatic water level control',
      'Heavy IP65 dustproof box',
    ],
    icon: Zap,
    tile: 'from-violet-500 via-purple-500 to-indigo-600',
    iconColor: 'text-white',
    texture: 'text-violet-200/50',
  },
  {
    id: 'p5',
    name: 'Electronic Descaler Anti-Scale 2L',
    brand: 'Pentair',
    category: 'Descalers',
    price: 3200,
    mrp: 4500,
    discount: '29% OFF',
    rating: 4.6,
    reviewsCount: 29,
    badge: 'Eco Pick',
    highlight: 'Zero Salt · Zero Chemical Injections',
    idealFor: '🌱 Apartments with Zero Salt Maintenance',
    specPills: ['Zero Salt Consumables', 'Pipe Surface Mounted', '🛡️ QR Sealed'],
    emi: '₹280/mo',
    inStock: true,
    features: [
      'Pipe-mounted inductive frequency',
      'Clears old pipe limescale',
      'Zero ongoing consumable cost',
    ],
    icon: Sparkles,
    tile: 'from-lime-400 via-green-500 to-emerald-600',
    iconColor: 'text-white',
    texture: 'text-lime-100/50',
  },
  {
    id: 'p6',
    name: 'Off-Grid Solar Inverter 5kW Heavy Duty',
    brand: 'ORG',
    category: 'Solar Systems',
    price: 45000,
    mrp: 58000,
    discount: '22% OFF',
    rating: 4.9,
    reviewsCount: 19,
    badge: 'Heavy Duty',
    highlight: 'Pure Sine Wave · Dual MPPT Charger',
    idealFor: '🏭 Farmhouses, Clinics & Unstable Grids',
    specPills: ['Pure Sine Wave MPPT', '48V/96V Battery Ready', '🛡️ QR Sealed'],
    emi: '₹3,150/mo',
    inStock: true,
    features: [
      'Handles heavy AC & motor startup loads',
      '48V / 96V battery compatibility',
      'LCD digital energy monitor',
    ],
    icon: Sun,
    tile: 'from-orange-400 via-amber-500 to-yellow-600',
    iconColor: 'text-white',
    texture: 'text-orange-100/50',
  },
]

export const CATEGORIES = [
  'All',
  'Solar Systems',
  'Water Softeners',
  'RO Purifiers',
  'Control Panels',
  'Descalers',
] as const

export type Category = (typeof CATEGORIES)[number]

export function mapDbProductToCatalog(p: any): CatalogProduct {
  const existing = CATALOG.find(
    c => c.name.trim().toLowerCase() === (p.name || '').trim().toLowerCase()
  )

  const catRaw = (((p.category || '') + ' ' + (p.name || '')).toLowerCase())
  let category: Category = 'Solar Systems'
  let Icon = Sun
  let tile = 'from-amber-400 via-orange-400 to-amber-600'
  let iconColor = 'text-white'
  let texture = 'text-amber-200/50'
  let idealFor = '🏡 Homes & Commercial Rooftops'
  let defaultHighlight = 'High-Efficiency Cells · Net-Metering Ready'

  if (catRaw.includes('softener') || catRaw.includes('valve') || catRaw.includes('resin') || catRaw.includes('vessel')) {
    category = 'Water Softeners'
    Icon = Droplets
    tile = 'from-sky-400 via-cyan-500 to-blue-600'
    texture = 'text-cyan-100/50'
    idealFor = '🚿 Hard Borewells & Bathrooms'
    defaultHighlight = '0 GPG Soft Water · Prevents Plumbing Limescale'
  } else if (catRaw.includes('ro') || catRaw.includes('purifier') || catRaw.includes('membrane') || catRaw.includes('skid')) {
    category = 'RO Purifiers'
    Icon = Shield
    tile = 'from-blue-500 via-indigo-500 to-blue-700'
    texture = 'text-blue-100/50'
    idealFor = '💧 Pure Drinking Water & Commercial RO'
    defaultHighlight = 'Multi-Stage Purification · Mineral Balanced TDS'
  } else if (catRaw.includes('panel') || catRaw.includes('control') || catRaw.includes('motor')) {
    category = 'Control Panels'
    Icon = Zap
    tile = 'from-emerald-500 via-teal-500 to-emerald-700'
    texture = 'text-emerald-100/50'
    idealFor = '⚡ Submersible Pumps & Industrial Motors'
    defaultHighlight = 'Phase & Dry-Run Safe · Prevents Motor Burnout'
  } else if (catRaw.includes('scaler') || catRaw.includes('descaler') || catRaw.includes('scalenor')) {
    category = 'Descalers'
    Icon = Sparkles
    tile = 'from-purple-500 via-violet-500 to-indigo-600'
    texture = 'text-purple-100/50'
    idealFor = '🏭 Heavy Pipelines & Scale Removal'
    defaultHighlight = 'Electronic Anti-Scale · Zero Chemical Treatment'
  } else if (catRaw.includes('solar') || catRaw.includes('tank') || catRaw.includes('heater') || catRaw.includes('inverter')) {
    category = 'Solar Systems'
    Icon = Sun
    tile = 'from-amber-400 via-orange-400 to-amber-600'
    texture = 'text-amber-200/50'
    idealFor = '🏡 Homes & Commercial Rooftops'
    defaultHighlight = 'High-Efficiency Solar · Net-Metering Ready'
  }

  const price = Number(p.selling_price) || 0
  const mrp = existing?.mrp || Math.round(price * 1.25)
  const discount = existing?.discount || (mrp > price ? `${Math.round(((mrp - price) / mrp) * 100)}% OFF` : 'Best Value')
  const total = Number(p.total_quantity) || 0
  const sold = Number(p.sold_quantity) || 0
  const available = total - sold
  const inStock = total === 0 || available > 0

  const brand = p.company?.name || existing?.brand || 'Renewable Energies'

  return {
    id: p.id,
    name: p.name,
    brand,
    category,
    price,
    mrp,
    discount,
    rating: existing?.rating || 4.8,
    reviewsCount: existing?.reviewsCount || (20 + (Math.abs((p.name || '').length * 5) % 45)),
    badge: inStock ? (price >= 40000 ? 'Bestseller' : 'In Stock') : 'Order on Demand',
    highlight: existing?.highlight || defaultHighlight,
    idealFor: existing?.idealFor || idealFor,
    specPills: existing?.specPills || [
      'OEM Certified',
      inStock ? (available > 0 ? `In Stock (${available} units)` : 'In Stock') : 'Order on Demand',
      '🛡️ QR Sealed',
    ],
    emi: `₹${Math.round(price / 12).toLocaleString('en-IN')}/mo`,
    inStock,
    features: existing?.features || [
      'Genuine OEM manufacturer warranty & support',
      'Doorstep delivery & certified technician setup',
      'Free site survey & water / load feasibility test',
    ],
    icon: existing?.icon || Icon,
    tile: existing?.tile || tile,
    iconColor: existing?.iconColor || iconColor,
    texture: existing?.texture || texture,
  }
}

/* ============================================================
   FEATURED CLIENTS & INSTITUTIONAL PARTNERS
   ============================================================ */

export interface ClientItem {
  name: string
  teluguName?: string
  sector: string
  location: string
  icon?: LucideIcon
  logo?: string
  badge?: string
  highlight?: boolean
  /** Icon tile tint */
  tint: string
  summary: string
  /** Headline metric for this installation */
  metric: { value: string; label: string }
}

export interface InstitutionalPartner {
  name: string
  teluguName: string
  abbr: string
  logo: string
  sector: string
  location: string
  scope: string
  metric: { value: string; label: string }
}

export const INSTITUTIONAL_CLIENTS: InstitutionalPartner[] = [
  {
    name: 'Government of Andhra Pradesh',
    teluguName: 'ఆంధ్రప్రదేశ్ ప్రభుత్వం',
    abbr: 'Govt. of AP',
    logo: '/images/clients/client1.png',
    sector: 'State Government Administration',
    location: 'AP & Rayalaseema',
    scope: 'Rooftop Solar EPC & Institutional Water Conditioning across public offices & health facilities.',
    metric: { value: '75+ kWp', label: 'Govt Solar Deployed' },
  },
  {
    name: 'Tirumala Tirupati Devasthanams (TTD)',
    teluguName: 'తిరుమల తిరుపతి దేవస్థానములు',
    abbr: 'TTD Tirumala',
    logo: '/images/clients/client2.png',
    sector: 'Premier Pilgrim Devasthanam',
    location: 'Tirumala & Tirupati',
    scope: 'High-capacity water softening, descaling & solar hot water systems across pilgrim amenities.',
    metric: { value: '1.2 Lakh L', label: 'Daily Soft Water' },
  },
  {
    name: 'Sri Padmavati Mahila Visvavidyalayam',
    teluguName: 'శ్రీ పద్మావతి మహిళా విశ్వవిద్యాలయము',
    abbr: 'SPMVV University',
    logo: '/images/clients/client3.png',
    sector: 'State Women’s University',
    location: 'Tirupati',
    scope: 'Grid-interactive rooftop solar arrays & institutional RO water plants across science blocks & hostels.',
    metric: { value: '50 kWp', label: 'Clean Power Grid' },
  },
  {
    name: 'Sri Venkateswara University',
    teluguName: 'శ్రీ వేంకటేశ్వర విశ్వవిద్యాలయము',
    abbr: 'SVU University',
    logo: '/images/clients/client4.png',
    sector: 'Premier Research Campus',
    location: 'Tirupati',
    scope: 'Central water softening systems, solar arrays & automated high-efficiency pump control panels.',
    metric: { value: '60 kWp', label: 'University Solar' },
  },
]

export const CLIENTS: ClientItem[] = [
  {
    name: 'Government of Andhra Pradesh',
    teluguName: 'ఆంధ్రప్రదేశ్ ప్రభుత్వం',
    sector: 'Government & Public Works',
    location: 'Andhra Pradesh',
    icon: Landmark,
    logo: '/images/clients/client1.png',
    badge: 'State Govt Authority',
    highlight: true,
    tint: 'bg-emerald-500/10 text-emerald-300 ring-emerald-400/25',
    summary:
      'Rooftop solar EPC installations across state administrative facilities and public health centers with direct DISCOM sync.',
    metric: { value: '75+ kWp', label: 'Govt Solar Array' },
  },
  {
    name: 'Tirumala Tirupati Devasthanams (TTD)',
    teluguName: 'తిరుమల తిరుపతి దేవస్థానములు',
    sector: 'Devasthanam & Pilgrimage',
    location: 'Tirumala & Tirupati',
    icon: Landmark,
    logo: '/images/clients/client2.png',
    badge: 'Iconic Pilgrimage Account',
    highlight: true,
    tint: 'bg-amber-500/10 text-amber-300 ring-amber-400/25',
    summary:
      'Commissioned automatic commercial water softeners and solar systems serving pilgrim choultries and dining halls.',
    metric: { value: '1.2L LPD', label: 'Soft Water Output' },
  },
  {
    name: 'Sri Padmavati Mahila Visvavidyalayam',
    teluguName: 'శ్రీ పద్మావతి మహిళా విశ్వవిద్యాలయము',
    sector: 'Higher Education (State University)',
    location: 'Tirupati',
    icon: GraduationCap,
    logo: '/images/clients/client3.png',
    badge: 'State University Partner',
    highlight: true,
    tint: 'bg-blue-500/10 text-blue-300 ring-blue-400/25',
    summary:
      'Installed 50 kWp grid-tied rooftop solar array and commercial RO purification systems across laboratories and student hostels.',
    metric: { value: '50 kWp', label: 'Grid-Tied Solar' },
  },
  {
    name: 'Sri Venkateswara University (SVU)',
    teluguName: 'శ్రీ వేంకటేశ్వర విశ్వవిద్యాలయము',
    sector: 'Premier Research Campus',
    location: 'Tirupati',
    icon: GraduationCap,
    logo: '/images/clients/client4.png',
    badge: 'Premier Campus Partner',
    highlight: true,
    tint: 'bg-purple-500/10 text-purple-300 ring-purple-400/25',
    summary:
      'Central hard water ion-exchange softening plant, solar rooftop infrastructure, and automated motor protection panels.',
    metric: { value: '60 kWp', label: 'Campus Clean Power' },
  },
  {
    name: 'Sree Venkateswara Clinic & Diagnostics',
    sector: 'Healthcare',
    location: 'Tirupati',
    icon: Hospital,
    tint: 'bg-blue-500/10 text-blue-300 ring-blue-400/25',
    summary:
      'Installed 15 kWp Rooftop Solar Array & 250 GPD Commercial Pentair RO Plant for dialysis water.',
    metric: { value: '15 kWp', label: 'Solar array' },
  },
  {
    name: 'Grand Rayalaseema Luxury Hotel',
    sector: 'Hospitality',
    location: 'Chittoor Highway',
    icon: Hotel,
    tint: 'bg-amber-500/10 text-amber-300 ring-amber-400/25',
    summary:
      'Commissioned ORG 200L Dual-Column Automatic Softeners across 72 guest rooms and commercial boilers.',
    metric: { value: '72', label: 'Rooms served' },
  },
  {
    name: 'Sri Vidyanikethan International Campus',
    sector: 'Education',
    location: 'Rangampet',
    icon: GraduationCap,
    tint: 'bg-purple-500/10 text-purple-300 ring-purple-400/25',
    summary:
      'Installed 30 kWp Grid-Tied Solar System offsetting 42,000 electricity units annually.',
    metric: { value: '42,000', label: 'Units offset / yr' },
  },
  {
    name: 'Rayalaseema Agro Cold Storage & Logistics',
    sector: 'Industrial',
    location: 'Nellore',
    icon: Factory,
    tint: 'bg-emerald-500/10 text-emerald-300 ring-emerald-400/25',
    summary:
      'Installed 50 kWp Industrial Array & HM Phase-Protection Pump Control Panels.',
    metric: { value: '50 kWp', label: 'Industrial array' },
  },
  {
    name: 'Balaji Mango Orchards & Dairy Farm',
    sector: 'Agriculture',
    location: 'Chandragiri',
    icon: Trees,
    tint: 'bg-green-500/10 text-green-300 ring-green-400/25',
    summary:
      'Configured 10 HP Solar Submersible Pump with automatic dry-run controllers across 35 acres.',
    metric: { value: '35 acres', label: 'Irrigated' },
  },
  {
    name: 'Apex Precision Engineering Works',
    sector: 'Manufacturing',
    location: 'Chittoor Industrial Estate',
    icon: Building2,
    tint: 'bg-cyan-500/10 text-cyan-300 ring-cyan-400/25',
    summary:
      'Deployed ORG Industrial Softener & 5kW Hybrid Inverter for uninterrupted CNC machinery.',
    metric: { value: '5 kW', label: 'Hybrid inverter' },
  },
]

/* ============================================================
   HERO TRUST SIGNALS
   ============================================================ */

export const HERO_HIGHLIGHTS = [
  {
    icon: Sun,
    title: '25-Year Solar Warranty',
    detail: 'Tier-1 Monocrystalline panels',
    accent: 'text-amber-300 bg-amber-400/15 ring-amber-300/25',
  },
  {
    icon: Droplets,
    title: '100% Scale-Free Soft Water',
    detail: 'Automatic ion-exchange columns',
    accent: 'text-cyan-300 bg-cyan-400/15 ring-cyan-300/25',
  },
  {
    icon: Shield,
    title: '24h Technician Dispatch',
    detail: 'On-site install & digital sign-off',
    accent: 'text-emerald-300 bg-emerald-400/15 ring-emerald-300/25',
  },
] as const

export const HERO_STATS = [
  { value: '85+', label: 'Commercial installations' },
  { value: '1.2 MW', label: 'Solar capacity deployed' },
  { value: '4.9/5', label: 'Verified customer rating' },
] as const
