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

/* ============================================================
   FEATURED CLIENTS
   ============================================================ */

export interface ClientItem {
  name: string
  sector: string
  location: string
  icon: LucideIcon
  /** Icon tile tint */
  tint: string
  summary: string
  /** Headline metric for this installation */
  metric: { value: string; label: string }
}

export const CLIENTS: ClientItem[] = [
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
