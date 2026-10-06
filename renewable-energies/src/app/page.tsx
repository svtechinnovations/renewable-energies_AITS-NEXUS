'use client'

import { useState, useEffect, useMemo } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import {
  Zap, Sun, Droplets, Shield, Wrench, Star, Phone,
  ArrowRight, CheckCircle2, Clock, MapPin,
  Sparkles, Check, Send, Building2, X, ShoppingBag, Eye, BadgeCheck,
  Percent, Award, ShieldCheck, PhoneCall,
  TrendingDown, Leaf, Users, FileCheck2, Menu,
  Calculator, MessageSquare, AlertTriangle, CheckCircle,
  Activity, Gauge, Cpu, SlidersHorizontal, Layers, Radio, ArrowUpRight, ArrowUp,
  Search,
} from 'lucide-react'
import {
  BRAND, CATALOG, CATEGORIES, CLIENTS, INSTITUTIONAL_CLIENTS, INITIAL_REVIEWS,
  HERO_HIGHLIGHTS, HERO_STATS, SOLAR_CALCULATOR_TIERS,
  WATER_DIAGNOSTIC_TIERS, SYSTEM_SCHEMATIC_STEPS, mapDbProductToCatalog,
  type Category, type CatalogProduct, type ReviewItem, type SolarTier,
  type WaterDiagnosticTier, type SchematicStep,
} from '@/lib/homeData'
import { cn } from '@/lib/utils'
import Reveal from '@/components/home/Reveal'

/* Category → icon, used by the showcase strip */
const CATEGORY_ICONS: Record<string, typeof Sun> = {
  'Solar Systems': Sun,
  'Water Softeners': Droplets,
  'RO Purifiers': Shield,
  'Control Panels': Zap,
  'Descalers': Sparkles,
}

const inr = (n: number) => n.toLocaleString('en-IN')

/* ============================================================
   SMALL SHARED PIECES
   ============================================================ */

function Stars({ rating, size = 14 }: { rating: number; size?: number }) {
  return (
    <div className="flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((s) => (
        <Star
          key={s}
          style={{ width: size, height: size }}
          className={s <= Math.round(rating) ? 'fill-amber-400 text-amber-400' : 'fill-slate-200 text-slate-200'}
        />
      ))}
    </div>
  )
}

function SectionLabel({ icon: Icon, children }: { icon: typeof Sun; children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-brand-700">
      <Icon className="w-3.5 h-3.5" />
      {children}
    </span>
  )
}

function getReviewMeta(r: ReviewItem) {
  const text = (r.review_text + ' ' + r.customer_name).toLowerCase()
  const name = r.customer_name

  if (text.includes('solar') || text.includes('bill') || text.includes('kw') || text.includes('sun')) {
    return {
      system: '☀️ 5kWp Rooftop Solar System',
      location: name.includes('Srinivasulu') ? 'Sree Venkateswara Clinic, Tirupati' : 'Chandragiri, Tirupati',
      outcome: '₹14,200 ➔ ₹950 Electricity Bill (-93%)',
      systemBadge: 'bg-amber-50 text-amber-800 border-amber-200/80',
      outcomeBadge: 'bg-emerald-50 text-emerald-800 border-emerald-200/80',
    }
  }

  if (text.includes('softener') || text.includes('limescale') || text.includes('hard water') || text.includes('vessel')) {
    return {
      system: '💧 ORG 100L Automatic Water Softener',
      location: name.includes('Raghunath') ? 'Balaji Nagar, Chandragiri' : 'Air Bypass Road, Tirupati',
      outcome: '100% Zero Limescale · TDS Optimized',
      systemBadge: 'bg-cyan-50 text-cyan-800 border-cyan-200/80',
      outcomeBadge: 'bg-teal-50 text-teal-800 border-teal-200/80',
    }
  }

  if (text.includes('ro') || text.includes('tds') || text.includes('pure') || text.includes('filter')) {
    return {
      system: '🏢 Pentair Commercial RO Plant',
      location: 'Korlagunta, Tirupati',
      outcome: 'Zero Microbes · 75 TDS Pure Water',
      systemBadge: 'bg-blue-50 text-blue-800 border-blue-200/80',
      outcomeBadge: 'bg-sky-50 text-sky-800 border-sky-200/80',
    }
  }

  return {
    system: '⚡ Automatic Pump & Motor Control Panel',
    location: 'Chittoor Highway & Farms',
    outcome: '0 Motor Burnouts · Phase & Dry-Run Safe',
    systemBadge: 'bg-purple-50 text-purple-800 border-purple-200/80',
    outcomeBadge: 'bg-indigo-50 text-indigo-800 border-indigo-200/80',
  }
}

/* ============================================================
   PAGE
   ============================================================ */

export default function HomePage() {
  const [reviews, setReviews] = useState<ReviewItem[]>(INITIAL_REVIEWS)
  const [reviewFilter, setReviewFilter] = useState<'All' | 'Solar' | 'Water' | 'Commercial'>('All')
  const [catalogProducts, setCatalogProducts] = useState<CatalogProduct[]>(CATALOG)
  const [productSearch, setProductSearch] = useState('')
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc'>('featured')
  const [productsLoading, setProductsLoading] = useState(false)
  const [selectedCategory, setSelectedCategory] = useState<Category>('All')
  const [selectedTier, setSelectedTier] = useState<SolarTier>(SOLAR_CALCULATOR_TIERS[1])
  const [heroConsoleTab, setHeroConsoleTab] = useState<'solar' | 'water'>('solar')
  const [selectedWaterTier, setSelectedWaterTier] = useState<WaterDiagnosticTier>(WATER_DIAGNOSTIC_TIERS[1])
  const [inquiryModal, setInquiryModal] = useState<CatalogProduct | null>(null)
  const [inquiryForm, setInquiryForm] = useState({ name: '', phone: '', address: '' })
  const [inquirySubmitted, setInquirySubmitted] = useState(false)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [showScrollTop, setShowScrollTop] = useState(false)

  /* Fetch live reviews */
  useEffect(() => {
    async function fetchReviews() {
      try {
        const supabase = createClient()
        const { data } = await supabase
          .from('reviews')
          .select('*')
          .eq('is_visible', true)
          .order('created_at', { ascending: false })
          .limit(8)

        if (data && data.length > 0) {
          const ids = new Set(data.map((r: ReviewItem) => r.id))
          const merged = [...data, ...INITIAL_REVIEWS.filter(f => !ids.has(f.id))]
          setReviews(merged)
        }
      } catch {
        // Silently keep the seeded reviews if Supabase is unreachable.
      }
    }
    fetchReviews()
  }, [])

  /* Fetch live products from database */
  useEffect(() => {
    async function fetchProducts() {
      try {
        setProductsLoading(true)
        const res = await fetch('/api/products')
        if (res.ok) {
          const json = await res.json()
          if (json?.products && Array.isArray(json.products) && json.products.length > 0) {
            const mapped = json.products.map(mapDbProductToCatalog)
            setCatalogProducts(mapped)
          }
        }
      } catch (err) {
        console.error('Failed to load live products:', err)
      } finally {
        setProductsLoading(false)
      }
    }
    fetchProducts()
  }, [])

  /* Condense the header once the user leaves the hero & track scroll-top */
  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 12)
      setShowScrollTop(window.scrollY > 300)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  /* Lock body scroll behind the inquiry modal */
  useEffect(() => {
    if (!inquiryModal) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [inquiryModal])

  function handleInquirySubmit(e: React.FormEvent) {
    e.preventDefault()
    setInquirySubmitted(true)
    setTimeout(() => {
      setInquirySubmitted(false)
      setInquiryModal(null)
      setInquiryForm({ name: '', phone: '', address: '' })
    }, 2500)
  }

  function scrollToCatalog(cat: Category) {
    setSelectedCategory(cat)
    setMobileNavOpen(false)
    const el = document.getElementById('products') || document.getElementById('catalog')
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const filteredCatalog = useMemo(() => {
    let list = catalogProducts

    // Filter by Category
    if (selectedCategory !== 'All') {
      list = list.filter(p => p.category === selectedCategory)
    }

    // Filter by Search text (product name, brand, highlight)
    if (productSearch.trim()) {
      const q = productSearch.toLowerCase().trim()
      list = list.filter(p =>
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.highlight.toLowerCase().includes(q)
      )
    }

    // Sort by Price or Featured
    if (sortBy === 'price-asc') {
      list = [...list].sort((a, b) => a.price - b.price)
    } else if (sortBy === 'price-desc') {
      list = [...list].sort((a, b) => b.price - a.price)
    }

    return list
  }, [catalogProducts, selectedCategory, productSearch, sortBy])

  const avgRating = (reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length).toFixed(1)

  /* Rating distribution for the reviews summary */
  const distribution = useMemo(() => {
    const buckets = [5, 4, 3, 2, 1].map(star => ({
      star,
      count: reviews.filter(r => Math.round(r.rating) === star).length,
    }))
    return buckets.map(b => ({ ...b, count: b.count, pct: reviews.length ? (b.count / reviews.length) * 100 : 0 }))
  }, [reviews])

  const displayedReviews = useMemo(() => {
    if (reviewFilter === 'All') return reviews
    return reviews.filter(r => {
      const text = (r.review_text + ' ' + r.customer_name).toLowerCase()
      if (reviewFilter === 'Solar') return text.includes('solar') || text.includes('bill') || text.includes('kw') || text.includes('sun')
      if (reviewFilter === 'Water') return text.includes('softener') || text.includes('hard water') || text.includes('limescale') || text.includes('vessel')
      return text.includes('ro') || text.includes('pump') || text.includes('panel') || text.includes('motor') || text.includes('pure') || text.includes('filter')
    })
  }, [reviews, reviewFilter])

  return (
    <div className="min-h-screen bg-white text-ink-900 antialiased selection:bg-brand-200 selection:text-brand-950 pb-16 md:pb-0">
      {/* ============================================================
          1 · ANNOUNCEMENT STRIP
          ============================================================ */}
      <div className="relative bg-brand-950 text-brand-100 overflow-hidden">
        <div className="absolute inset-0 bg-grid opacity-40" aria-hidden />
        <div className="absolute -top-16 left-1/4 w-72 h-32 bg-brand-500/20 blur-3xl rounded-full" aria-hidden />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1.5 py-2.5 text-[11px] sm:text-xs">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="inline-flex items-center gap-1 bg-gradient-to-r from-solar-400 to-amber-500 text-amber-950 font-black px-2 py-0.5 rounded-md text-[10px] uppercase tracking-wider shrink-0">
                <Award className="w-3 h-3" />
                PM Surya Ghar
              </span>
              <span className="text-brand-200/90">
                Get up to <strong className="text-white font-bold">₹78,000</strong>
                <span className="hidden sm:inline"> Govt Subsidy on Rooftop Solar</span>
                <span className="hidden sm:inline mx-1.5 text-brand-700">·</span>
                <span className="block sm:inline font-semibold text-brand-100">Free Site Survey</span>
              </span>
            </div>
            <div className="flex items-center gap-4 sm:gap-5 text-brand-300">
              <span className="hidden md:inline-flex items-center gap-1.5">
                <MapPin className="w-3 h-3" />
                Serving {BRAND.serviceArea}
              </span>
              <span className="inline-flex items-center gap-1.5 text-white/90">
                <PhoneCall className="w-3 h-3 text-brand-300" />
                <span className="hidden sm:inline">Direct Call / WhatsApp:</span>
                <strong className="font-bold text-white">{BRAND.phoneDisplay}</strong>
              </span>
              <Link
                href="/login"
                className="hidden lg:inline-flex items-center gap-1 text-brand-300 hover:text-white font-semibold transition-colors underline underline-offset-4 decoration-brand-600"
              >
                Staff &amp; Technician Portal
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* ============================================================
          2 · HEADER
          ============================================================ */}
      <header
        className={`sticky top-0 z-40 border-b transition-all duration-300 ${
          scrolled
            ? 'bg-white/85 backdrop-blur-xl border-ink-200/70 shadow-soft'
            : 'bg-white border-transparent'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className={`flex items-center justify-between gap-4 transition-all duration-300 ${scrolled ? 'h-14' : 'h-16'}`}>
            {/* Brand */}
            <Link href="/" className="flex items-center gap-2.5 shrink-0 group">
              <span className="relative w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 via-emerald-500 to-teal-500 flex items-center justify-center text-white shadow-glow ring-1 ring-emerald-400/30 transition-transform group-hover:scale-105">
                <Zap className="w-[18px] h-[18px] drop-shadow-xs" fill="currentColor" />
              </span>
              <span className="leading-none">
                <span className="block text-[15px] font-black tracking-tight text-ink-900 font-display">
                  {BRAND.name}
                </span>
                <span className="block text-[9.5px] text-brand-700 font-bold tracking-[0.16em] uppercase mt-0.5">
                  {BRAND.tagline}
                </span>
              </span>
            </Link>

            {/* Desktop navigation */}
            <nav className="hidden lg:flex items-center gap-0.5 text-[13px] font-semibold text-ink-600">
              {[
                { label: 'Products', cat: 'All' as Category },
                { label: 'Solar Systems', cat: 'Solar Systems' as Category },
                { label: 'Water Softeners', cat: 'Water Softeners' as Category },
                { label: 'RO Purifiers', cat: 'RO Purifiers' as Category },
              ].map(item => (
                <button
                  key={item.label}
                  onClick={() => scrollToCatalog(item.cat)}
                  className="relative px-3 py-2 rounded-lg hover:text-brand-700 hover:bg-brand-50/70 transition-colors cursor-pointer"
                >
                  {item.label}
                </button>
              ))}
              <a
                href="#clients"
                className="px-3 py-2 rounded-lg hover:text-brand-700 hover:bg-brand-50/70 transition-colors"
              >
                Clients
              </a>
              <a
                href="#reviews"
                className="px-3 py-2 rounded-lg hover:text-brand-700 hover:bg-brand-50/70 transition-colors"
              >
                Reviews
              </a>
            </nav>

            {/* Actions */}
            <div className="flex items-center gap-2">
              <a
                href={BRAND.phoneHref}
                className="hidden md:inline-flex items-center gap-2 text-[12.5px] font-bold px-3 py-2 rounded-lg text-brand-800 bg-brand-50 hover:bg-brand-100 ring-1 ring-brand-200 transition-colors"
              >
                <span className="relative flex w-1.5 h-1.5">
                  <span className="absolute inline-flex w-full h-full rounded-full bg-brand-500 animate-ping" />
                  <span className="relative inline-flex w-1.5 h-1.5 rounded-full bg-brand-600" />
                </span>
                {BRAND.phoneDisplay}
              </a>
              <Link
                href="/login"
                className="hidden sm:inline-flex items-center gap-1.5 text-[12.5px] font-bold px-3.5 py-2 rounded-lg bg-ink-950 hover:bg-ink-800 text-white transition-all hover:shadow-lift"
              >
                Login
              </Link>
              <button
                onClick={() => setMobileNavOpen(v => !v)}
                aria-label="Toggle navigation"
                aria-expanded={mobileNavOpen}
                className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg text-ink-600 hover:bg-ink-100 transition-colors cursor-pointer"
              >
                {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile navigation drawer */}
        {mobileNavOpen && (
          <div className="lg:hidden border-t border-ink-100 bg-white/95 backdrop-blur-xl">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 grid gap-1">
              {CATEGORIES.map(cat => (
                <button
                  key={cat}
                  onClick={() => scrollToCatalog(cat)}
                  className="text-left px-3 py-2.5 rounded-lg text-sm font-semibold text-ink-700 hover:bg-brand-50 hover:text-brand-700 transition-colors cursor-pointer"
                >
                  {cat}
                </button>
              ))}
              <div className="h-px bg-ink-100 my-1.5" />
              <a
                href="#clients"
                onClick={() => setMobileNavOpen(false)}
                className="px-3 py-2.5 rounded-lg text-sm font-semibold text-ink-700 hover:bg-brand-50 transition-colors"
              >
                Clients
              </a>
              <a
                href="#reviews"
                onClick={() => setMobileNavOpen(false)}
                className="px-3 py-2.5 rounded-lg text-sm font-semibold text-ink-700 hover:bg-brand-50 transition-colors"
              >
                Reviews
              </a>
              <Link
                href="/login"
                className="mt-1.5 px-3 py-2.5 rounded-lg text-sm font-bold text-center bg-ink-950 text-white"
              >
                Staff &amp; Technician Login
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* ============================================================
          3 · HERO SECTION (CLEAN-TECH ENGINEERING ARCHITECTURE)
          ============================================================ */}
      <section className="relative overflow-hidden bg-[#070c16] text-white border-b border-slate-800/80">
        {/* Precision Engineering Telemetry Top Bar */}
        <div className="border-b border-slate-800/80 bg-slate-950/90 text-[11px] text-slate-400 py-2.5 px-4 backdrop-blur-md">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3 font-mono">
            <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
              <span className="flex items-center gap-1.5 text-emerald-400 font-semibold tracking-wide">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
                DISPATCH &amp; EPC OPERATIONS LIVE
              </span>
              <span className="hidden sm:inline text-slate-700">|</span>
              <span className="hidden sm:inline text-slate-300">
                📍 TIRUPATI HQ · 13.6288° N, 79.4192° E
              </span>
              <span className="hidden lg:inline text-slate-700">|</span>
              <span className="hidden lg:inline text-amber-300/90">
                ☀️ RAYALASEEMA IRRADIANCE: 5.42 kWh/m²/DAY
              </span>
            </div>
            <div className="flex items-center gap-3 text-slate-300">
              <span className="inline-flex items-center gap-1 text-sky-300 bg-sky-950/80 ring-1 ring-sky-500/30 px-2 py-0.5 rounded text-[10.5px] font-bold">
                🏛️ MNRE PM-SURYA GHAR REGISTERED
              </span>
              <span className="hidden md:inline text-slate-400 text-[10.5px]">
                APCPDCL NET-METER SYNCED
              </span>
            </div>
          </div>
        </div>

        {/* Blueprint mesh background (structural, no blurry neon rainbow blobs) */}
        <div 
          className="absolute inset-0 opacity-[0.06] pointer-events-none" 
          style={{
            backgroundImage: 'linear-gradient(#38bdf8 1px, transparent 1px), linear-gradient(90deg, #38bdf8 1px, transparent 1px)',
            backgroundSize: '36px 36px',
          }}
          aria-hidden 
        />
        <div 
          className="absolute top-0 right-0 w-[45rem] h-[45rem] bg-emerald-600/[0.04] rounded-full blur-[140px] pointer-events-none"
          aria-hidden
        />
        <div 
          className="absolute bottom-0 left-0 w-[40rem] h-[40rem] bg-sky-600/[0.03] rounded-full blur-[140px] pointer-events-none"
          aria-hidden
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-10 items-start">
            {/* Left Column: Authoritative Clean-Tech Engineering Copy */}
            <div className="lg:col-span-7">
              <Reveal>
                <div className="inline-flex flex-wrap items-center gap-2 rounded-xl bg-slate-900/90 border border-slate-800 px-3.5 py-1.5 shadow-sm">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400 mr-1">
                    Authorized OEM Hardware:
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[10.5px] font-bold bg-amber-500/15 text-amber-300 border border-amber-400/25">
                    ☀️ Supreme Solar
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[10.5px] font-bold bg-cyan-500/15 text-cyan-300 border border-cyan-400/25">
                    💧 Pentair
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[10.5px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-400/25">
                    🌿 ORG Water
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[10.5px] font-bold bg-purple-500/15 text-purple-300 border border-purple-400/25">
                    ⚡ HM Scalenor
                  </span>
                </div>
              </Reveal>

              <Reveal delay={70}>
                <h1 className="font-display mt-5 text-[2.2rem] leading-[1.08] sm:text-5xl lg:text-[3.25rem] font-black tracking-tight text-white">
                  Precision Solar Rooftops &amp; Automated Water Systems{' '}
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-emerald-300 to-sky-300">
                    Engineered for South India.
                  </span>
                </h1>
              </Reveal>

              <Reveal delay={140}>
                <p className="mt-5 text-[15px] sm:text-base text-slate-300 max-w-2xl leading-relaxed">
                  Tirupati &amp; Rayalaseema&apos;s specialized clean-tech EPC contractors. We install MNRE-registered TOPCon bifacial solar arrays with direct PM Surya Ghar DBT subsidies and automatic digital-valve water softeners built for 600–1,400+ PPM borewells.
                </p>
              </Reveal>

              {/* Action row */}
              <Reveal delay={210}>
                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <a
                    href="#catalog"
                    className="group inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-white text-slate-950 font-bold text-sm shadow-lift hover:bg-slate-100 transition-all active:scale-[0.98]"
                  >
                    <ShoppingBag className="w-4 h-4 text-emerald-600" />
                    Explore Product Catalog
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                  </a>
                  <a
                    href={BRAND.whatsappHref}
                    className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm border border-emerald-400/30 transition-all active:scale-[0.98] shadow-glow"
                  >
                    <PhoneCall className="w-4 h-4" />
                    Book Free Site Survey
                  </a>
                  <a
                    href="#architecture"
                    className="inline-flex items-center gap-2 px-4 py-3.5 rounded-xl text-slate-300 hover:text-white font-semibold text-sm border border-slate-800 hover:border-slate-700 bg-slate-900/60 hover:bg-slate-800/60 transition-all"
                  >
                    <Layers className="w-4 h-4 text-sky-400" />
                    System Architecture
                  </a>
                </div>
              </Reveal>

              {/* Engineering Specifications / Trust row */}
              <Reveal delay={280}>
                <div className="mt-8 pt-6 border-t border-slate-800/80 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-slate-300">
                  <div className="flex items-start gap-2.5">
                    <span className="w-6 h-6 rounded-lg bg-emerald-500/15 text-emerald-400 border border-emerald-400/25 flex items-center justify-center shrink-0 mt-0.5">
                      <Check className="w-3.5 h-3.5" />
                    </span>
                    <div>
                      <span className="font-bold text-white block">₹78,000 Direct DBT</span>
                      <span className="text-slate-400 text-[11px]">Subsidy deposited to bank</span>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <span className="w-6 h-6 rounded-lg bg-sky-500/15 text-sky-400 border border-sky-400/25 flex items-center justify-center shrink-0 mt-0.5">
                      <Zap className="w-3.5 h-3.5" />
                    </span>
                    <div>
                      <span className="font-bold text-white block">APCPDCL Net-Meter</span>
                      <span className="text-slate-400 text-[11px]">14-Day sync &amp; DISCOM approval</span>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <span className="w-6 h-6 rounded-lg bg-amber-500/15 text-amber-400 border border-amber-400/25 flex items-center justify-center shrink-0 mt-0.5">
                      <ShieldCheck className="w-3.5 h-3.5" />
                    </span>
                    <div>
                      <span className="font-bold text-white block">25-Yr Linear Yield</span>
                      <span className="text-slate-400 text-[11px]">Certified on-site engineering</span>
                    </div>
                  </div>
                </div>
              </Reveal>
            </div>

            {/* Right Column: Dual-Mode Clean-Tech Interactive Console */}
            <div className="lg:col-span-5">
              <Reveal delay={180}>
                <div className="relative rounded-2xl bg-slate-900/90 border border-slate-700/80 shadow-2xl overflow-hidden backdrop-blur-xl">
                  {/* Console Header Bar */}
                  <div className="p-3.5 sm:p-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
                    <div className="flex items-center gap-1.5 p-1 bg-slate-900 rounded-xl border border-slate-800">
                      <button
                        type="button"
                        onClick={() => setHeroConsoleTab('solar')}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                          heroConsoleTab === 'solar'
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-400/40 shadow-sm'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <Sun className="w-3.5 h-3.5 text-amber-400" />
                        Solar Subsidy
                      </button>
                      <button
                        type="button"
                        onClick={() => setHeroConsoleTab('water')}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                          heroConsoleTab === 'water'
                            ? 'bg-sky-500/20 text-sky-300 border border-sky-400/40 shadow-sm'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <Droplets className="w-3.5 h-3.5 text-sky-400" />
                        Water Diagnostic
                      </button>
                    </div>

                    <span className="font-mono text-[10.5px] text-slate-400 hidden sm:inline-flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      {heroConsoleTab === 'solar' ? 'APCPDCL Tariff 2026' : 'Rayalaseema TDS Lab'}
                    </span>
                  </div>

                  {/* TAB 1: SOLAR SUBSIDY ENGINE */}
                  {heroConsoleTab === 'solar' && (
                    <div className="p-5 sm:p-6 space-y-4">
                      {/* Step 1: Select monthly bill */}
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <label className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                            1. Select APCPDCL Monthly Bill
                          </label>
                          <span className="text-[10px] text-amber-400 font-bold bg-amber-400/10 px-2 py-0.5 rounded border border-amber-400/20">
                            PM Surya Ghar DBT
                          </span>
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          {SOLAR_CALCULATOR_TIERS.map(tier => {
                            const active = selectedTier.id === tier.id
                            return (
                              <button
                                key={tier.id}
                                type="button"
                                onClick={() => setSelectedTier(tier)}
                                className={`relative p-2.5 rounded-xl text-left transition-all cursor-pointer border ${
                                  active
                                    ? 'bg-amber-500/15 border-amber-400/60 text-white shadow-sm ring-1 ring-amber-400/30'
                                    : 'bg-slate-950/60 hover:bg-slate-800/60 border-slate-800 text-slate-300'
                                }`}
                              >
                                {tier.badge && (
                                  <span className="absolute -top-2 right-1.5 bg-amber-400 text-slate-950 font-black text-[8px] uppercase tracking-wider px-1.5 py-0.5 rounded-full shadow">
                                    {tier.badge}
                                  </span>
                                )}
                                <span className="block text-[11.5px] font-bold">{tier.label}</span>
                                <span className="block text-[9.5px] opacity-75 truncate">{tier.range}</span>
                              </button>
                            )
                          })}
                        </div>
                      </div>

                      {/* Dynamic Results Card */}
                      <div className="rounded-xl bg-slate-950 border border-slate-800 p-4 space-y-3.5 font-sans">
                        <div className="flex items-center justify-between pb-2.5 border-b border-slate-800/80">
                          <div>
                            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block">
                              Recommended Array
                            </span>
                            <span className="text-sm font-black text-white">{selectedTier.systemSize} (TOPCon)</span>
                          </div>
                          <div className="text-right">
                            <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-400 block">
                              Direct Govt Subsidy (DBT)
                            </span>
                            <span className="text-sm font-black text-emerald-300">₹{inr(selectedTier.subsidy)}</span>
                          </div>
                        </div>

                        {/* Bill Comparison Grid */}
                        <div className="grid grid-cols-2 gap-2">
                          <div className="rounded-lg bg-slate-900/90 border border-slate-800 p-2.5">
                            <span className="text-[10px] uppercase font-mono tracking-wider text-slate-400 block">
                              Current Electricity Bill
                            </span>
                            <span className="text-lg font-black text-slate-400 line-through decoration-rose-500/80 decoration-2">
                              {selectedTier.oldBill}
                            </span>
                          </div>
                          <div className="rounded-lg bg-emerald-950/50 border border-emerald-500/30 p-2.5">
                            <span className="text-[10px] uppercase font-mono tracking-wider text-emerald-400 font-semibold block">
                              New Net-Meter Bill
                            </span>
                            <span className="text-lg font-black text-white">{selectedTier.newBill}</span>
                          </div>
                        </div>

                        {/* Telemetry Metrics */}
                        <div className="grid grid-cols-2 gap-2 pt-1 text-[11px] border-t border-slate-850">
                          <div>
                            <span className="text-slate-400 block text-[10px]">Monthly Solar Yield:</span>
                            <span className="font-mono font-bold text-amber-300">{selectedTier.unitsPerMonth}</span>
                          </div>
                          <div className="text-right">
                            <span className="text-slate-400 block text-[10px]">Estimated Payback:</span>
                            <span className="font-mono font-bold text-emerald-300">~22 Months</span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-slate-800/80 text-[11.5px]">
                          <span className="text-slate-300 font-medium">5-Year Cumulative Savings:</span>
                          <span className="font-display font-black text-amber-300 text-sm">{selectedTier.fiveYearSavings}</span>
                        </div>
                      </div>

                      {/* CTA Button */}
                      <button
                        type="button"
                        onClick={() => {
                          const solarProduct = CATALOG.find(p => p.category === 'Solar Systems') || CATALOG[0]
                          setInquiryModal(solarProduct)
                        }}
                        className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-black text-[12.5px] shadow-lg flex items-center justify-center gap-2 transition-all active:scale-[0.98] cursor-pointer"
                      >
                        <Sparkles className="w-4 h-4 text-slate-950" />
                        Claim ₹{inr(selectedTier.subsidy)} Subsidy &amp; Book Free Survey
                        <ArrowRight className="w-4 h-4" />
                      </button>
                      <p className="text-center text-[10px] text-slate-400">
                        ⚡ 24h Doorstep Rooftop Feasibility Assessment by Certified Solar Engineers
                      </p>
                    </div>
                  )}

                  {/* TAB 2: BOREWELL HARDNESS & LIMESCALE DIAGNOSTIC */}
                  {heroConsoleTab === 'water' && (
                    <div className="p-5 sm:p-6 space-y-4">
                      {/* Step 1: Select Groundwater TDS */}
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <label className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                            1. Select Groundwater TDS / Hardness
                          </label>
                          <span className="text-[10px] text-sky-400 font-bold bg-sky-400/10 px-2 py-0.5 rounded border border-sky-400/20">
                            Borewell Diagnostic
                          </span>
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          {WATER_DIAGNOSTIC_TIERS.map(tier => {
                            const active = selectedWaterTier.id === tier.id
                            return (
                              <button
                                key={tier.id}
                                type="button"
                                onClick={() => setSelectedWaterTier(tier)}
                                className={`relative p-2.5 rounded-xl text-left transition-all cursor-pointer border ${
                                  active
                                    ? 'bg-sky-500/15 border-sky-400/60 text-white shadow-sm ring-1 ring-sky-400/30'
                                    : 'bg-slate-950/60 hover:bg-slate-800/60 border-slate-800 text-slate-300'
                                }`}
                              >
                                {tier.badge && (
                                  <span className="absolute -top-2 right-1 bg-sky-400 text-slate-950 font-black text-[7.5px] uppercase tracking-wider px-1 py-0.5 rounded-full shadow">
                                    {tier.badge}
                                  </span>
                                )}
                                <span className="block text-[11px] font-bold">{tier.label}</span>
                                <span className="block text-[9px] opacity-75 truncate">{tier.locationExample.split(',')[0]}</span>
                              </button>
                            )
                          })}
                        </div>
                      </div>

                      {/* Diagnostic Results Card */}
                      <div className="rounded-xl bg-slate-950 border border-slate-800 p-4 space-y-3 font-sans">
                        <div className="flex items-center justify-between pb-2.5 border-b border-slate-800/80">
                          <div>
                            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block">
                              Detected Hardness Level
                            </span>
                            <span className="text-xs font-bold text-white">{selectedWaterTier.hardnessLevel}</span>
                          </div>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${selectedWaterTier.severityBadge}`}>
                            {selectedWaterTier.tdsRange}
                          </span>
                        </div>

                        {/* Symptoms / Threat alert */}
                        <div className="rounded-lg bg-rose-950/30 border border-rose-800/40 p-2.5 space-y-1">
                          <span className="text-[10px] font-mono uppercase tracking-wider text-rose-300 font-bold block flex items-center gap-1.5">
                            <AlertTriangle className="w-3 h-3 text-rose-400" />
                            Appliance &amp; Health Risk:
                          </span>
                          <p className="text-[11px] text-rose-200/90 leading-tight">
                            {selectedWaterTier.applianceDamage}
                          </p>
                        </div>

                        {/* Recommended Solution */}
                        <div className="grid grid-cols-2 gap-2 text-[11px]">
                          <div className="rounded-lg bg-slate-900 border border-slate-800 p-2">
                            <span className="text-[10px] font-mono uppercase text-slate-400 block">Softener Sizing</span>
                            <span className="font-bold text-sky-300 truncate block">{selectedWaterTier.recommendedSoftener}</span>
                            <span className="text-[9.5px] text-slate-400">{selectedWaterTier.vesselSize}</span>
                          </div>
                          <div className="rounded-lg bg-slate-900 border border-slate-800 p-2">
                            <span className="text-[10px] font-mono uppercase text-slate-400 block">Resin &amp; Regeneration</span>
                            <span className="font-bold text-emerald-300 block">{selectedWaterTier.resinVolume}</span>
                            <span className="text-[9.5px] text-slate-400">{selectedWaterTier.saltRegenDays}</span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-slate-800/80 text-[11.5px]">
                          <span className="text-slate-300 font-medium">5-Year Plumbing Savings:</span>
                          <span className="font-display font-black text-sky-300 text-xs sm:text-sm">
                            {selectedWaterTier.fiveYearPlumbingSavings}
                          </span>
                        </div>
                      </div>

                      {/* CTA Button */}
                      <button
                        type="button"
                        onClick={() => {
                          const softener = CATALOG.find(p => p.category === 'Water Softeners') || CATALOG[1]
                          setInquiryModal(softener)
                        }}
                        className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-sky-400 to-cyan-500 hover:from-sky-300 hover:to-cyan-400 text-slate-950 font-black text-[12.5px] shadow-lg flex items-center justify-center gap-2 transition-all active:scale-[0.98] cursor-pointer"
                      >
                        <Droplets className="w-4 h-4 text-slate-950" />
                        Book Free On-Site Water TDS &amp; Hardness Test
                        <ArrowRight className="w-4 h-4" />
                      </button>
                      <p className="text-center text-[10px] text-slate-400">
                        💧 Certified technician visits with digital TDS meter &amp; titration kit (Zero Charge)
                      </p>
                    </div>
                  )}
                </div>
              </Reveal>
            </div>
          </div>
        </div>

        {/* Precision Engineering Stats Band */}
        <div className="relative border-t border-slate-800/80 bg-slate-950/80 backdrop-blur-md">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <dl className="grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-800/80">
              <Reveal delay={0}>
                <div className="py-6 sm:py-7 pr-4 sm:pr-8">
                  <dt className="text-[10.5px] font-mono font-semibold uppercase tracking-wider text-slate-400">
                    Solar Capacity Deployed
                  </dt>
                  <dd className="font-display mt-1.5 text-2xl sm:text-3xl font-black text-white tracking-tight">
                    1.2 MW+
                  </dd>
                  <span className="text-[10.5px] text-amber-400/90 font-medium">Bifacial TOPCon &amp; Mono PERC</span>
                </div>
              </Reveal>

              <Reveal delay={80}>
                <div className="py-6 sm:py-7 pl-4 sm:pl-8 pr-4 sm:pr-8">
                  <dt className="text-[10.5px] font-mono font-semibold uppercase tracking-wider text-slate-400">
                    Commercial &amp; Healthcare
                  </dt>
                  <dd className="font-display mt-1.5 text-2xl sm:text-3xl font-black text-white tracking-tight">
                    85+ Clients
                  </dd>
                  <span className="text-[10.5px] text-sky-400/90 font-medium">Clinics, Hotels &amp; Agro Farms</span>
                </div>
              </Reveal>

              <Reveal delay={160}>
                <div className="py-6 sm:py-7 pl-4 sm:pl-8 pr-4 sm:pr-8">
                  <dt className="text-[10.5px] font-mono font-semibold uppercase tracking-wider text-slate-400">
                    Zero Limescale Guarantee
                  </dt>
                  <dd className="font-display mt-1.5 text-2xl sm:text-3xl font-black text-white tracking-tight">
                    100% Scale-Free
                  </dd>
                  <span className="text-[10.5px] text-emerald-400/90 font-medium">Automatic Ion-Exchange Resin</span>
                </div>
              </Reveal>

              <Reveal delay={240}>
                <div className="py-6 sm:py-7 pl-4 sm:pl-8">
                  <dt className="text-[10.5px] font-mono font-semibold uppercase tracking-wider text-slate-400">
                    Govt DBT Subsidy Cap
                  </dt>
                  <dd className="font-display mt-1.5 text-2xl sm:text-3xl font-black text-white tracking-tight">
                    ₹78,000
                  </dd>
                  <span className="text-[10.5px] text-purple-300 font-medium">Direct Bank Transfer (PM Surya)</span>
                </div>
              </Reveal>
            </dl>
          </div>
        </div>

        {/* Institutional Authority Trust Strip */}
        <div className="border-t border-slate-800/80 bg-slate-950/90 py-3 px-4 backdrop-blur-md">
          <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-3 text-xs">
            <span className="text-slate-400 font-mono text-[11px] uppercase tracking-wider shrink-0 flex items-center gap-1.5">
              <BadgeCheck className="w-3.5 h-3.5 text-emerald-400" />
              Major Institutional &amp; Government Accounts:
            </span>
            <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-6">
              {INSTITUTIONAL_CLIENTS.map((inst) => (
                <div key={inst.name} className="flex items-center gap-2 group">
                  <span className="w-7 h-7 rounded-full bg-white p-0.5 flex items-center justify-center shadow-xs ring-1 ring-white/40 shrink-0 overflow-hidden group-hover:scale-105 transition-transform">
                    <img src={inst.logo} alt={inst.name} className="w-full h-full object-contain" />
                  </span>
                  <span className="text-slate-300 text-[11px] sm:text-[11.5px] font-semibold group-hover:text-white transition-colors">
                    {inst.abbr}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================
          3.2 · ENGINEERED SYSTEM ARCHITECTURE SCHEMATIC
          ============================================================ */}
      <section id="architecture" className="relative bg-[#0b1322] text-white py-16 sm:py-20 border-b border-slate-800 overflow-hidden">
        {/* Fine technical blueprint grid */}
        <div 
          className="absolute inset-0 opacity-[0.04] pointer-events-none" 
          style={{
            backgroundImage: 'radial-gradient(#38bdf8 1px, transparent 1px)',
            backgroundSize: '24px 24px',
          }}
          aria-hidden 
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="max-w-3xl">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-[0.14em] text-emerald-400 bg-emerald-950/60 border border-emerald-500/30 px-3 py-1 rounded-md">
                <Cpu className="w-3.5 h-3.5 text-emerald-400" />
                Integrated Engineering Architecture
              </span>
              <h2 className="font-display mt-3.5 text-3xl sm:text-4xl font-black tracking-tight text-white">
                How Our Integrated Clean-Tech System Operates
              </h2>
              <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed">
                From rooftop photon absorption to scale-free tap water, see how Renewable Energies synchronizes your property&apos;s power and water infrastructure into an automated, zero-waste loop.
              </p>
            </div>
          </Reveal>

          {/* 4-Step Architecture Schematic Cards */}
          <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {SYSTEM_SCHEMATIC_STEPS.map((step, idx) => {
              const borderStyles = {
                amber: 'border-amber-400/30 hover:border-amber-400/60 bg-gradient-to-b from-amber-950/20 to-slate-900/90',
                emerald: 'border-emerald-400/30 hover:border-emerald-400/60 bg-gradient-to-b from-emerald-950/20 to-slate-900/90',
                purple: 'border-purple-400/30 hover:border-purple-400/60 bg-gradient-to-b from-purple-950/20 to-slate-900/90',
                cyan: 'border-cyan-400/30 hover:border-cyan-400/60 bg-gradient-to-b from-cyan-950/20 to-slate-900/90',
              }[step.color]

              const badgeStyles = {
                amber: 'bg-amber-400/15 text-amber-300 border-amber-400/30',
                emerald: 'bg-emerald-400/15 text-emerald-300 border-emerald-400/30',
                purple: 'bg-purple-400/15 text-purple-300 border-purple-400/30',
                cyan: 'bg-cyan-400/15 text-cyan-300 border-cyan-400/30',
              }[step.color]

              return (
                <Reveal key={step.step} delay={idx * 80}>
                  <div className={`relative h-full rounded-2xl border p-5 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 shadow-lg ${borderStyles}`}>
                    <div>
                      {/* Top Step Counter & Tag */}
                      <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                        <span className="font-mono text-xl font-black text-slate-500">
                          {step.step}
                        </span>
                        <span className={`text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded border ${badgeStyles}`}>
                          {step.tag}
                        </span>
                      </div>

                      <h3 className="font-display text-lg font-black text-white mt-4">
                        {step.title}
                      </h3>

                      {/* Specs pills */}
                      <div className="mt-2 space-y-1">
                        <span className="text-[11px] font-mono text-slate-300 font-semibold block">
                          ⚡ {step.specs}
                        </span>
                        <span className="text-[10.5px] font-mono text-emerald-400 block">
                          ✓ {step.efficiency}
                        </span>
                      </div>

                      <p className="mt-3.5 text-xs text-slate-300 leading-relaxed">
                        {step.description}
                      </p>
                    </div>

                    <div className="mt-5 pt-3 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400 font-mono">
                      <span>Phase {step.step} Verified</span>
                      <span className="text-emerald-400 font-bold">100% Synced</span>
                    </div>
                  </div>
                </Reveal>
              )
            })}
          </div>
        </div>
      </section>

      {/* ============================================================
          3.5 · HARD WATER PROBLEM VS SOLUTION (LABORATORY TELEMETRY)
          ============================================================ */}
      <section className="relative bg-slate-50 py-16 sm:py-20 border-b border-slate-200 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="max-w-3xl mx-auto text-center">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-[0.14em] text-emerald-800 bg-emerald-100/80 border border-emerald-300 px-3 py-1 rounded-md">
                <Droplets className="w-3.5 h-3.5 text-emerald-700" />
                Groundwater Chemistry &amp; Degradation Analysis
              </span>
              <h2 className="font-display mt-3.5 text-3xl sm:text-4xl font-black tracking-tight text-slate-900">
                Untreated Borewell Water vs. Conditioned Soft Water
              </h2>
              <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
                Most borewells across Tirupati, Chittoor &amp; Rayalaseema test between 600–1,200+ PPM total hardness. Here is the operational comparison between untreated groundwater and water conditioned through an automated ion-exchange column:
              </p>
            </div>
          </Reveal>

          {/* Comparison Cards Grid */}
          <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8 max-w-5xl mx-auto">
            {/* 🔴 Left: Raw Borewell Water */}
            <Reveal delay={80}>
              <div className="h-full rounded-2xl bg-white border-2 border-rose-300/80 p-6 sm:p-7 flex flex-col justify-between shadow-sm hover:shadow-md transition-shadow">
                <div>
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <span className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-rose-800 bg-rose-100/90 px-3 py-1 rounded-md uppercase tracking-wider">
                      <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                      Raw Borewell Water (Untreated)
                    </span>
                    <span className="font-mono text-[11px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                      800+ PPM Hardness
                    </span>
                  </div>

                  <h3 className="font-display text-xl font-black text-slate-900 mt-4 leading-snug">
                    Heavy Calcification &amp; Thermal Coil Burnout
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Continuous chemical damage observed in Rayalaseema borewell samples:
                  </p>

                  <ul className="mt-5 space-y-3.5 font-sans">
                    {[
                      'Thick calcium carbonate (CaCO₃) encrustation on chrome fixtures & designer Italian tiles',
                      'Geyser heating coils burn out every 14–18 months due to thermal insulation by scale (₹3,500 recurring repair)',
                      '50% soap & shampoo precipitation into curd; leaves hair brittle, frizzy & causes scalp dandruff',
                      'Chokes domestic RO membranes and builds irreversible scale inside solar hot-water collectors',
                    ].map((point, pi) => (
                      <li key={pi} className="flex items-start gap-2.5 text-[12.5px] text-slate-700 leading-snug">
                        <span className="w-5 h-5 rounded-md bg-rose-100 text-rose-700 flex items-center justify-center shrink-0 mt-0.5 font-bold text-xs">
                          ✕
                        </span>
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-7 pt-4 border-t border-rose-200 flex items-center justify-between text-xs text-rose-800 font-bold font-mono">
                  <span>Annual Hardware Depreciation:</span>
                  <span className="text-sm font-black text-rose-900">~₹18,000 – ₹25,000/yr</span>
                </div>
              </div>
            </Reveal>

            {/* 🟢 Right: Treated Soft Water */}
            <Reveal delay={160}>
              <div className="h-full rounded-2xl bg-white border-2 border-emerald-400 p-6 sm:p-7 flex flex-col justify-between shadow-md ring-1 ring-emerald-500/20 hover:shadow-lg transition-shadow relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-100/50 blur-2xl rounded-full pointer-events-none" />
                <div>
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <span className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-emerald-900 bg-emerald-100 px-3 py-1 rounded-md uppercase tracking-wider">
                      <CheckCircle className="w-3.5 h-3.5 text-emerald-700" />
                      Conditioned Soft Water (ORG / Pentair)
                    </span>
                    <span className="font-mono text-[11px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-300">
                      0 GPG (Chemically Soft)
                    </span>
                  </div>

                  <h3 className="font-display text-xl font-black text-slate-900 mt-4 leading-snug">
                    Complete Scale-Free Protection &amp; 3x Lifespan
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Delivered continuously across all bathrooms, geysers &amp; kitchens:
                  </p>

                  <ul className="mt-5 space-y-3.5 font-sans">
                    {[
                      '100% scale-free, sparkling chrome taps, shower glass & vitrified tiles forever',
                      'Geysers, washing machines & dishwashers retain 100% heating efficiency with zero coil burnout',
                      'Silky soft water lathering instantly with 60% less soap; preserves skin hydration & hair health',
                      'Zero limescale constriction in concealed CPVC plumbing lines; maintains full water pressure in rain showers',
                    ].map((point, pi) => (
                      <li key={pi} className="flex items-start gap-2.5 text-[12.5px] text-slate-800 leading-snug">
                        <span className="w-5 h-5 rounded-md bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0 mt-0.5 font-bold text-xs">
                          ✓
                        </span>
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-7 pt-4 border-t border-emerald-200 flex items-center justify-between text-xs text-emerald-900 font-bold font-mono">
                  <span>5-Year Infrastructure Savings:</span>
                  <span className="text-sm font-black text-emerald-800">₹90,000+ Saved</span>
                </div>
              </div>
            </Reveal>
          </div>

          {/* Test Water Callout */}
          <Reveal delay={240}>
            <div className="mt-8 max-w-3xl mx-auto rounded-2xl bg-brand-50 border border-brand-200 p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-xl bg-brand-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                  <Droplets className="w-5 h-5" />
                </span>
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-ink-900">
                    Not sure about your borewell water hardness?
                  </h4>
                  <p className="text-[11px] sm:text-xs text-ink-500 mt-0.5">
                    Our certified technician will visit your site with digital testing equipment for <strong>FREE</strong>.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  const softener = CATALOG.find(p => p.category === 'Water Softeners') || CATALOG[1]
                  setInquiryModal(softener)
                }}
                className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-ink-950 hover:bg-brand-700 text-white font-bold text-xs transition-colors cursor-pointer active:scale-95"
              >
                <Sparkles className="w-3.5 h-3.5 text-solar-400" />
                Book Free Water Test
              </button>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ============================================================
          4 · PRODUCTS CATALOG
          ============================================================ */}
      <section id="products" className="relative bg-ink-50/60 scroll-mt-20">
        <div id="catalog" className="absolute -top-20" aria-hidden="true" />
        <div className="absolute inset-x-0 top-0 h-72 bg-grid-ink opacity-60 [mask-image:linear-gradient(to_bottom,black,transparent)]" aria-hidden />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
          {/* Section head */}
          <Reveal>
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
              <div className="max-w-2xl">
                <SectionLabel icon={ShoppingBag}>Products &amp; Pricing</SectionLabel>
                <h2 className="font-display mt-3 text-3xl sm:text-4xl font-black tracking-tight text-ink-900">
                  All Products &amp; Equipment
                </h2>
                <p className="mt-3 text-sm text-ink-500 leading-relaxed">
                  Browse genuine OEM solar panels, water softeners, commercial RO plants &amp; control panels — transparent pricing with subsidy paperwork and installation included.
                </p>
              </div>

              {/* Value props */}
              <div className="flex flex-wrap gap-2.5">
                {[
                  { icon: Percent, label: 'Up to 29% off list' },
                  { icon: FileCheck2, label: 'Subsidy filing included' },
                  { icon: Wrench, label: 'Install + service' },
                ].map(({ icon: Icon, label }) => (
                  <span
                    key={label}
                    className="inline-flex items-center gap-2 text-[11.5px] font-semibold text-ink-700 bg-white ring-1 ring-ink-200 px-3 py-2 rounded-xl shadow-soft"
                  >
                    <Icon className="w-3.5 h-3.5 text-brand-600" />
                    {label}
                  </span>
                ))}
              </div>
            </div>
          </Reveal>

          {/* Category filter & Search / Sort controls */}
          <Reveal delay={80}>
            <div className="mt-8 space-y-4">
              {/* Category buttons */}
              <div className="flex flex-wrap items-center gap-2">
                {CATEGORIES.map(cat => {
                  const active = selectedCategory === cat
                  const count = cat === 'All' ? catalogProducts.length : catalogProducts.filter(p => p.category === cat).length
                  return (
                    <button
                      key={cat}
                      onClick={() => setSelectedCategory(cat)}
                      aria-pressed={active}
                      className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-[12.5px] font-bold transition-all cursor-pointer ${
                        active
                          ? 'bg-ink-950 text-white shadow-lift'
                          : 'bg-white text-ink-600 ring-1 ring-ink-200 hover:ring-brand-300 hover:text-brand-700 shadow-soft'
                      }`}
                    >
                      {cat}
                      <span
                        className={`text-[10px] font-black px-1.5 py-0.5 rounded-md ${
                          active ? 'bg-white/15 text-white' : 'bg-ink-100 text-ink-500'
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  )
                })}
              </div>

              {/* Search + Sort Bar */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
                {/* Search box */}
                <div className="relative flex-1 max-w-md">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-400" />
                  <input
                    type="text"
                    value={productSearch}
                    onChange={e => setProductSearch(e.target.value)}
                    placeholder="Search products by name, brand, capacity..."
                    className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-white border border-ink-200 text-sm text-ink-900 placeholder:text-ink-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 shadow-soft"
                  />
                  {productSearch && (
                    <button
                      onClick={() => setProductSearch('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-700 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Sort selector & Count indicator */}
                <div className="flex items-center gap-3 justify-between sm:justify-end">
                  <span className="text-xs text-ink-500 font-medium">
                    Showing <strong className="text-ink-900 font-bold">{filteredCatalog.length}</strong> of {catalogProducts.length} items
                  </span>

                  <select
                    value={sortBy}
                    onChange={e => setSortBy(e.target.value as any)}
                    className="bg-white border border-ink-200 text-xs font-semibold text-ink-700 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-brand-500/20 shadow-soft cursor-pointer"
                  >
                    <option value="featured">Featured First</option>
                    <option value="price-asc">Price: Low to High</option>
                    <option value="price-desc">Price: High to Low</option>
                  </select>
                </div>
              </div>
            </div>
          </Reveal>

          {/* Empty state when search has 0 results */}
          {filteredCatalog.length === 0 ? (
            <div className="mt-8 p-12 text-center bg-white rounded-3xl ring-1 ring-ink-200 shadow-soft">
              <ShoppingBag className="w-10 h-10 text-ink-300 mx-auto mb-3" />
              <h3 className="text-base font-bold text-ink-800">No products match your search</h3>
              <p className="text-xs text-ink-500 mt-1">Try searching for a different keyword or select &ldquo;All&rdquo; categories.</p>
              <button
                onClick={() => { setProductSearch(''); setSelectedCategory('All') }}
                className="mt-4 px-4 py-2 bg-ink-950 text-white rounded-xl text-xs font-bold hover:bg-brand-700 transition-colors cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            /* Product grid */
            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {filteredCatalog.map((prod, i) => {
              const Icon = prod.icon
              return (
                <Reveal key={prod.id} delay={(i % 3) * 90}>
                  <article className="group relative h-full flex flex-col rounded-3xl bg-white ring-1 ring-ink-200/80 shadow-card hover:shadow-lift hover:ring-brand-300/70 hover:-translate-y-1 transition-all duration-300 overflow-hidden">
                    {/* ---- Icon tile ---- */}
                    <div className="relative p-4 pb-0">
                      <div
                        className={`relative h-40 rounded-2xl overflow-hidden bg-gradient-to-br ${prod.tile} ring-1 ring-black/5`}
                      >
                        {/* textures */}
                        <div className="absolute inset-0 bg-dots opacity-[0.18] text-white" aria-hidden />
                        <div
                          className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.4),transparent_60%)]"
                          aria-hidden
                        />
                        {/* travelling sheen on hover */}
                        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
                          <div className="tile-sheen absolute top-0 -left-1/3 h-full w-1/3 bg-gradient-to-r from-transparent via-white/35 to-transparent" />
                        </div>

                        {/* badges */}
                        <div className="absolute top-3 left-3 flex items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 bg-ink-950/85 backdrop-blur-sm text-white text-[10px] font-black px-2 py-1 rounded-lg uppercase tracking-wider ring-1 ring-white/10">
                            <Star className="w-2.5 h-2.5 fill-solar-400 text-solar-400" />
                            {prod.badge}
                          </span>
                        </div>
                        <span className="absolute top-3 right-3 bg-white/90 backdrop-blur-sm text-ink-800 text-[10.5px] font-black px-2 py-1 rounded-lg ring-1 ring-black/5 tracking-wide">
                          {prod.brand}
                        </span>

                        {/* focal icon */}
                        <div className="absolute inset-0 flex items-center justify-center">
                          <span className="relative inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-white/15 backdrop-blur-sm ring-1 ring-white/30 shadow-lg transition-transform duration-500 group-hover:scale-110 group-hover:-rotate-3">
                            <Icon className="w-10 h-10 text-white drop-shadow" strokeWidth={1.6} />
                          </span>
                        </div>

                        {/* discount flag */}
                        <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 bg-white text-ink-900 text-[10.5px] font-black px-2 py-1 rounded-lg shadow-soft">
                          <TrendingDown className="w-3 h-3 text-brand-600" />
                          {prod.discount}
                        </span>
                      </div>
                    </div>

                    {/* ---- Body ---- */}
                    <div className="flex flex-col flex-1 p-5">
                      <div className="flex items-center gap-2">
                        <Stars rating={prod.rating} size={13} />
                        <span className="text-[11.5px] font-bold text-ink-700">{prod.rating}</span>
                        <span className="text-[11.5px] text-ink-400">({prod.reviewsCount})</span>
                        <span className="ml-auto text-[10.5px] font-semibold text-ink-400">{prod.category}</span>
                      </div>

                      {/* Ideal For Badge */}
                      <div className="mt-2.5">
                        <span className="inline-flex items-center text-[11px] font-bold text-ink-700 bg-ink-100/80 px-2.5 py-1 rounded-md">
                          {prod.idealFor}
                        </span>
                      </div>

                      <h3 className="font-display mt-2 text-[16.5px] font-bold leading-snug text-ink-900 group-hover:text-brand-700 transition-colors">
                        {prod.name}
                      </h3>

                      <p className="mt-2 inline-flex items-start gap-1.5 text-[11px] font-semibold text-brand-800 bg-brand-50 ring-1 ring-brand-100 px-2.5 py-1.5 rounded-lg">
                        <Sparkles className="w-3 h-3 mt-px shrink-0 text-brand-600" />
                        {prod.highlight}
                      </p>

                      {/* 3 Spec Badges */}
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {prod.specPills.map((pill, pi) => (
                          <span
                            key={pi}
                            className="inline-flex items-center text-[10px] font-bold px-2 py-0.5 rounded-md bg-brand-50 text-brand-800 ring-1 ring-brand-200/60"
                          >
                            {pill}
                          </span>
                        ))}
                      </div>

                      <ul className="mt-4 space-y-1.5">
                        {prod.features.map((f, fi) => (
                          <li key={fi} className="flex items-start gap-2 text-[12px] text-ink-600 leading-snug">
                            <Check className="w-3.5 h-3.5 text-brand-600 shrink-0 mt-0.5" strokeWidth={3} />
                            <span>{f}</span>
                          </li>
                        ))}
                      </ul>

                      {/* Pricing */}
                      <div className="mt-auto pt-5">
                        <div className="flex items-end justify-between gap-3">
                          <div>
                            <div className="flex items-baseline gap-2">
                              <span className="font-display text-[26px] font-black text-ink-900 tracking-tight">
                                ₹{inr(prod.price)}
                              </span>
                              <span className="text-[12px] text-ink-400 line-through">₹{inr(prod.mrp)}</span>
                            </div>
                            <p className="text-[10.5px] text-brand-700 font-bold mt-0.5">
                              Save ₹{inr(prod.mrp - prod.price)} on list price
                            </p>
                          </div>
                        </div>

                        {/* EMI pill */}
                        <div className="mt-2.5 inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-800 bg-emerald-50 ring-1 ring-emerald-200/80 px-2.5 py-1 rounded-lg">
                          <span>💳</span>
                          <span>No-Cost EMI from <strong className="text-emerald-950 font-black">{prod.emi}</strong></span>
                        </div>

                        {/* Dual Action CTAs */}
                        <div className="mt-4 flex gap-2">
                          <button
                            onClick={() => setInquiryModal(prod)}
                            className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-ink-950 hover:bg-brand-700 text-white font-bold text-xs transition-all active:scale-[0.98] cursor-pointer shadow-sm"
                          >
                            <ShoppingBag className="w-3.5 h-3.5" />
                            Book Demo
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                          <a
                            href={`https://wa.me/919440012345?text=${encodeURIComponent(`Hi Renewable Energies, I want a quote for ${prod.name} (₹${inr(prod.price)}). Please send details.`)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm transition-all active:scale-[0.98]"
                            title="WhatsApp Quote"
                          >
                            <MessageSquare className="w-3.5 h-3.5 fill-white" />
                            <span className="hidden sm:inline">WhatsApp</span>
                          </a>
                        </div>
                      </div>
                    </div>
                  </article>
                </Reveal>
              )
            })}
          </div>
          )}

          {/* Category showcase strip */}
          <Reveal delay={120}>
            <div className="mt-12 rounded-3xl bg-white ring-1 ring-ink-200/80 shadow-soft p-2">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-1">
                {CATEGORIES.filter(c => c !== 'All').map(cat => {
                  const Icon = CATEGORY_ICONS[cat] ?? Sun
                  const count = catalogProducts.filter(p => p.category === cat).length
                  return (
                    <button
                      key={cat}
                      onClick={() => setSelectedCategory(cat)}
                      className="group flex flex-col items-center gap-2 py-5 px-3 rounded-2xl hover:bg-brand-50/60 transition-colors cursor-pointer"
                    >
                      <span className="inline-flex items-center justify-center w-11 h-11 rounded-2xl bg-gradient-to-br from-ink-50 to-ink-100 ring-1 ring-ink-200/80 text-ink-600 group-hover:from-brand-500 group-hover:to-brand-700 group-hover:text-white group-hover:ring-brand-600/40 transition-all duration-300 group-hover:scale-105">
                        <Icon className="w-5 h-5" strokeWidth={1.8} />
                      </span>
                      <span className="text-[12px] font-bold text-ink-700 group-hover:text-brand-700 text-center leading-tight transition-colors">
                        {cat}
                      </span>
                      <span className="text-[10.5px] text-ink-400 font-semibold">
                        {count} {count === 1 ? 'product' : 'products'}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ============================================================
          5 · CLIENTS
          ============================================================ */}
      <section id="clients" className="relative bg-ink-950 text-white py-16 sm:py-20 scroll-mt-20 overflow-hidden">
        <div className="absolute inset-0 bg-grid opacity-30" aria-hidden />
        <div className="absolute -top-24 right-1/4 w-[28rem] h-[28rem] rounded-full bg-brand-600/15 blur-[120px]" aria-hidden />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-white/10">
              <div className="max-w-2xl">
                <span className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-brand-400">
                  <Building2 className="w-3.5 h-3.5" />
                  Our Commercial &amp; Institutional Clients
                </span>
                <h2 className="font-display mt-3 text-3xl sm:text-4xl font-black tracking-tight text-white">
                  Trusted by 85+ Facilities Across {BRAND.serviceArea}
                </h2>
                <p className="mt-3 text-sm text-ink-400 leading-relaxed">
                  Healthcare, hospitality, education, industry and agriculture — every installation
                  commissioned, audited and backed by an active service agreement.
                </p>
              </div>

              {/* Sector chips */}
              <div className="flex flex-wrap gap-2">
                {['Healthcare', 'Hospitality', 'Education', 'Industrial', 'Agriculture', 'Manufacturing'].map(s => (
                  <span
                    key={s}
                    className="text-[11px] font-semibold text-ink-300 ring-1 ring-white/12 bg-white/[0.04] px-2.5 py-1.5 rounded-lg"
                  >
                    {s}
                  </span>
                ))}
              </div>
            </div>
          </Reveal>

          {/* Marquee of client names with official logos */}
          <div className="marquee-wrap relative mt-8 marquee-mask overflow-hidden">
            <div className="marquee-track flex w-max items-center gap-10">
              {[...CLIENTS, ...CLIENTS].map((c, i) => {
                const Icon = c.icon
                return (
                  <span
                    key={`${c.name}-${i}`}
                    className="flex items-center gap-3 text-[13px] font-semibold text-ink-300 hover:text-white transition-colors whitespace-nowrap"
                  >
                    {c.logo ? (
                      <span className="w-7 h-7 rounded-full bg-white p-0.5 flex items-center justify-center shrink-0 shadow-sm ring-1 ring-white/30 overflow-hidden">
                        <img src={c.logo} alt={c.name} className="w-full h-full object-contain" />
                      </span>
                    ) : Icon ? (
                      <Icon className="w-4 h-4 text-brand-400/80 shrink-0" />
                    ) : null}
                    <span>{c.name}</span>
                    {c.teluguName && (
                      <span className="text-[11px] text-ink-500 font-normal">({c.teluguName})</span>
                    )}
                    <span className="text-ink-700">·</span>
                    <span className="text-[11px] text-ink-500">{c.location}</span>
                  </span>
                )
              })}
            </div>
          </div>

          {/* ── Flagship Institutional & Public Accounts ── */}
          <div className="mt-12">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <div className="flex items-center gap-2">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                </span>
                <h3 className="text-xs font-mono uppercase tracking-wider text-emerald-400 font-bold">
                  Flagship Institutional &amp; Government Accounts
                </h3>
              </div>
              <span className="text-[11px] text-ink-400 font-mono">
                Active Service Agreements &amp; Certified Deployments
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {INSTITUTIONAL_CLIENTS.map((inst, idx) => (
                <Reveal key={inst.name} delay={idx * 80}>
                  <div className="h-full rounded-3xl bg-gradient-to-b from-white/[0.08] to-white/[0.03] border border-white/12 hover:border-emerald-400/50 p-5 backdrop-blur-md transition-all duration-300 flex flex-col group hover:shadow-glow">
                    {/* Top row: Emblem badge + verified tag */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="w-16 h-16 rounded-2xl bg-white p-2 flex items-center justify-center shadow-lg ring-1 ring-white/40 shrink-0 group-hover:scale-105 transition-transform overflow-hidden">
                        <img src={inst.logo} alt={inst.name} className="w-full h-full object-contain" />
                      </div>
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-300 bg-emerald-950/80 ring-1 ring-emerald-500/30 px-2 py-0.5 rounded-full shrink-0 font-mono">
                        <BadgeCheck className="w-3 h-3 text-emerald-400" />
                        Verified
                      </span>
                    </div>

                    {/* Titles */}
                    <div className="mt-4">
                      <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block">
                        {inst.sector}
                      </span>
                      <h4 className="text-sm font-bold text-white mt-1 leading-snug group-hover:text-emerald-300 transition-colors">
                        {inst.name}
                      </h4>
                      <p className="text-[11px] text-slate-400 mt-0.5 leading-snug font-medium">
                        {inst.teluguName}
                      </p>
                    </div>

                    {/* Scope */}
                    <p className="text-[11.5px] text-slate-300/90 mt-3 leading-relaxed">
                      {inst.scope}
                    </p>

                    {/* Bottom metric */}
                    <div className="mt-auto pt-4 border-t border-white/10 flex items-center justify-between text-xs">
                      <span className="text-slate-400 text-[10.5px]">{inst.metric.label}</span>
                      <span className="font-mono font-bold text-emerald-300 text-[13px]">{inst.metric.value}</span>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>

          {/* ── Commercial, Healthcare & Industrial Installations ── */}
          <div className="mt-12">
            <h3 className="text-xs font-mono uppercase tracking-wider text-slate-400 font-bold mb-4">
              Healthcare, Hospitality &amp; Industry Installations
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {CLIENTS.slice(4).map((client, i) => {
                const Icon = client.icon
                return (
                  <Reveal key={client.name} delay={(i % 3) * 90}>
                    <article className="group h-full flex flex-col rounded-3xl bg-white/[0.035] ring-1 ring-white/10 p-5 backdrop-blur-sm hover:bg-white/[0.06] hover:ring-brand-400/40 transition-all duration-300">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`inline-flex items-center justify-center w-10 h-10 rounded-2xl ring-1 shrink-0 ${client.tint}`}
                          >
                            {Icon && <Icon className="w-5 h-5" strokeWidth={1.8} />}
                          </span>
                          <span className="min-w-0">
                            <span className="block text-[12.5px] font-bold text-white leading-tight">
                              {client.sector}
                            </span>
                            <span className="block text-[10.5px] text-ink-500 font-mono mt-0.5 truncate">
                              {client.location}
                            </span>
                          </span>
                        </div>
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-brand-300 bg-brand-500/10 ring-1 ring-brand-400/25 px-2 py-1 rounded-full shrink-0">
                          <BadgeCheck className="w-3 h-3" />
                          Verified
                        </span>
                      </div>

                      <h4 className="mt-4 text-[14.5px] font-bold text-white leading-snug">{client.name}</h4>
                      <p className="mt-2 text-[12px] text-ink-400 leading-relaxed">{client.summary}</p>

                      <div className="mt-5 pt-4 border-t border-white/10 flex items-end justify-between">
                        <div>
                          <p className="font-display text-xl font-black text-brand-300 leading-none">
                            {client.metric.value}
                          </p>
                          <p className="text-[10.5px] text-ink-500 mt-1">{client.metric.label}</p>
                        </div>
                        <span className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold text-ink-400">
                          <ShieldCheck className="w-3.5 h-3.5 text-brand-400" />
                          Active SLA
                        </span>
                      </div>
                    </article>
                  </Reveal>
                )
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================
          6 · REVIEWS
          ============================================================ */}
      <section id="reviews" className="relative bg-gradient-to-b from-slate-50/70 via-white to-slate-50/90 py-20 sm:py-24 scroll-mt-20 overflow-hidden">
        {/* Subtle background glow */}
        <div className="absolute top-1/4 -left-32 w-96 h-96 bg-amber-400/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-10 right-0 w-96 h-96 bg-emerald-400/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <div className="max-w-3xl mb-12">
            <Reveal>
              <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200/80 px-3.5 py-1 text-xs font-bold uppercase tracking-wider mb-3">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                100% Verified On-Site Sign-Offs
              </div>
              <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-slate-900 leading-tight">
                Trusted by Homeowners &amp; Clinics Across AP &amp; Telangana
              </h2>
              <p className="mt-4 text-base text-slate-600 leading-relaxed">
                Every review below was collected digitally on-site by our field service technicians directly after completing equipment installation, water hardness testing, or net-meter synchronization.
              </p>
            </Reveal>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Column: Trust Summary & Featured Happy Customer Spotlight */}
            <div className="lg:col-span-4 space-y-6">
              <Reveal>
                {/* Trust Scorecard */}
                <div className="rounded-3xl bg-white border border-slate-200/80 p-6 shadow-sm">
                  <div className="flex items-center justify-between pb-5 border-b border-slate-100">
                    <div>
                      <div className="flex items-baseline gap-2">
                        <span className="font-display text-5xl font-black text-slate-900 leading-none">
                          {avgRating}
                        </span>
                        <span className="text-sm font-semibold text-slate-400">/ 5.0</span>
                      </div>
                      <div className="mt-2.5">
                        <Stars rating={Number(avgRating)} size={16} />
                      </div>
                      <p className="text-xs text-slate-500 font-medium mt-1">
                        Based on {reviews.length}+ verified installations
                      </p>
                    </div>

                    <div className="text-right">
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                        <BadgeCheck className="w-3.5 h-3.5" />
                        100% Genuine
                      </span>
                      <p className="text-[11px] text-slate-400 mt-2 font-mono">Tirupati · Chittoor</p>
                    </div>
                  </div>

                  {/* Rating breakdown bars */}
                  <div className="py-4 space-y-2 border-b border-slate-100">
                    {distribution.map(({ star, pct }) => (
                      <div key={star} className="flex items-center gap-2 text-xs">
                        <span className="font-bold text-slate-600 w-3">{star}</span>
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400 shrink-0" />
                        <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-amber-400 to-amber-500 rounded-full transition-all duration-500"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="text-[11px] font-medium text-slate-400 w-8 text-right tabular-nums">
                          {Math.round(pct)}%
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Trust guarantees list */}
                  <div className="pt-4 space-y-2.5 text-xs text-slate-600">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>On-site water hardness &amp; solar audit verified</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>Zero fake or unverified web submissions</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>Direct OEM warranty registered on delivery</span>
                    </div>
                  </div>
                </div>

                {/* Happy Customer Installation Spotlight Card */}
                <div className="rounded-3xl bg-gradient-to-br from-brand-900 to-ink-950 text-white p-6 shadow-md border border-brand-800/40 relative overflow-hidden mt-6">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-solar-500/20 rounded-full blur-2xl pointer-events-none" />

                  <div className="flex items-center justify-between mb-4">
                    <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-solar-300 bg-white/10 px-2.5 py-1 rounded-full border border-white/15">
                      <Sparkles className="w-3 h-3 text-solar-400" />
                      Customer Spotlight
                    </span>
                    <span className="text-[11px] text-brand-300 font-mono">Verified Rooftop</span>
                  </div>

                  {/* Customer quote and photo thumbnail */}
                  <div className="flex items-start gap-3 mb-3">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-solar-400 to-amber-500 text-ink-950 font-black text-sm flex items-center justify-center shrink-0 shadow-md">
                      KS
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-white">Dr. K. Srinivasulu</h4>
                      <p className="text-xs text-brand-200">Sree Venkateswara Clinic &amp; Diagnostics</p>
                      <p className="text-[11px] text-brand-300/80 mt-0.5">Tirupati · 15 kWp Solar Rooftop</p>
                    </div>
                  </div>

                  <p className="text-xs text-slate-200 leading-relaxed italic border-l-2 border-solar-400/80 pl-3 my-3">
                    &ldquo;Our electricity bill dropped from ₹14,200 to barely ₹950 in month one. The team handled APCPDCL net-metering approvals without any hassle.&rdquo;
                  </p>

                  <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between">
                    <div>
                      <p className="text-[10px] uppercase font-bold text-brand-300">Monthly Bill Reduction</p>
                      <p className="text-base font-black text-solar-300 leading-none mt-1">₹13,250 Saved / Mo</p>
                    </div>
                    <button
                      onClick={() => setInquiryModal(CATALOG[0])}
                      className="px-3 py-1.5 rounded-xl bg-white text-ink-950 hover:bg-brand-50 text-xs font-bold transition-all shadow-sm cursor-pointer"
                    >
                      Get Similar Quote
                    </button>
                  </div>
                </div>
              </Reveal>
            </div>

            {/* Right Column: Review Cards Grid with Filter Pills */}
            <div className="lg:col-span-8">
              {/* Category Filter Pills */}
              <div className="flex flex-wrap items-center gap-2 mb-6">
                {[
                  { label: 'All Reviews', cat: 'All' },
                  { label: '☀️ Solar Rooftop', cat: 'Solar' },
                  { label: '💧 Water Softeners', cat: 'Water' },
                  { label: '🏢 RO Purifiers & Panels', cat: 'Commercial' },
                ].map(tab => (
                  <button
                    key={tab.cat}
                    onClick={() => setReviewFilter(tab.cat as any)}
                    className={cn(
                      'px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border',
                      reviewFilter === tab.cat
                        ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                        : 'bg-white text-slate-600 border-slate-200/80 hover:bg-slate-50'
                    )}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Cards Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {displayedReviews.map((r, i) => {
                  const meta = getReviewMeta(r)
                  const initials = r.customer_name
                    .replace(/^(Dr|Mr|Mrs|Ms)\.?\s+/i, '')
                    .split(' ')
                    .filter(Boolean)
                    .slice(0, 2)
                    .map(w => w[0])
                    .join('')
                    .toUpperCase() || 'C'

                  return (
                    <Reveal key={r.id} delay={(i % 2) * 75}>
                      <article className="h-full flex flex-col justify-between rounded-3xl bg-white border border-slate-200/80 hover:border-slate-300 p-5 shadow-xs hover:shadow-md transition-all duration-200 group">
                        <div>
                          {/* Card Top Row: Avatar + Name + Rating */}
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="relative">
                                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-slate-100 to-slate-200 border border-slate-200/80 text-slate-800 flex items-center justify-center font-bold text-xs tracking-wider shrink-0 shadow-2xs">
                                  {initials}
                                </div>
                                <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-emerald-500 border-2 border-white flex items-center justify-center text-white">
                                  <Check className="w-2.5 h-2.5 stroke-[3]" />
                                </span>
                              </div>

                              <div className="min-w-0">
                                <h3 className="text-sm font-bold text-slate-900 leading-tight truncate">
                                  {r.customer_name}
                                </h3>
                                <p className="text-[11.5px] text-slate-500 flex items-center gap-1 mt-0.5 truncate">
                                  <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                                  {meta.location}
                                </p>
                              </div>
                            </div>

                            <div className="shrink-0 flex flex-col items-end">
                              <Stars rating={r.rating} size={13} />
                              <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded-md mt-1 border border-amber-200/60 tabular-nums">
                                {r.rating}.0 / 5.0
                              </span>
                            </div>
                          </div>

                          {/* Equipment & Outcome Badges */}
                          <div className="mt-3.5 space-y-1.5">
                            <div className={cn('inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-[11px] font-semibold border', meta.systemBadge)}>
                              {meta.system}
                            </div>
                            <div>
                              <span className={cn('inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] font-bold border', meta.outcomeBadge)}>
                                {meta.outcome}
                              </span>
                            </div>
                          </div>

                          {/* Customer Review Quote */}
                          <p className="mt-3 text-[12.5px] text-slate-700 leading-relaxed font-normal">
                            &ldquo;{r.review_text}&rdquo;
                          </p>
                        </div>

                        {/* Footer Sign-off strip */}
                        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
                          <span className="flex items-center gap-1.5 font-medium tabular-nums">
                            <Clock className="w-3 h-3 text-slate-400" />
                            {new Date(r.created_at).toLocaleDateString('en-IN', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })}
                          </span>
                          <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200/60 text-[10.5px]">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            Technician Sign-off
                          </span>
                        </div>
                      </article>
                    </Reveal>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================
          7 · CTA BAND
          ============================================================ */}
      <section className="relative bg-ink-50/60 pb-16 sm:pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="relative overflow-hidden rounded-4xl bg-gradient-to-br from-brand-800 via-brand-700 to-ink-950 p-8 sm:p-12 shadow-lift">
              <div className="absolute inset-0 bg-grid opacity-30" aria-hidden />
              <div
                className="absolute -bottom-24 -right-16 w-[26rem] h-[26rem] rounded-full bg-lagoon-500/25 blur-[100px]"
                aria-hidden
              />

              <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-8">
                <div className="max-w-2xl">
                  <span className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-brand-200">
                    <Users className="w-3.5 h-3.5" />
                    Free Site Survey
                  </span>
                  <h2 className="font-display mt-3 text-2xl sm:text-3xl font-black tracking-tight text-white">
                    Not sure which system your site needs?
                  </h2>
                  <p className="mt-3 text-sm text-brand-100/85 leading-relaxed">
                    Share your last electricity bill or water hardness reading. Our engineer visits, measures
                    the site, and returns a sized recommendation with subsidy and payback figures — at no cost.
                  </p>

                  <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2.5 text-[12px] text-brand-100/80">
                    {['Rooftop & shadow analysis', 'Subsidy eligibility check', 'Payback estimate in writing'].map(t => (
                      <span key={t} className="inline-flex items-center gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-brand-300" />
                        {t}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-3 shrink-0 w-full sm:w-auto">
                  <a
                    href={BRAND.phoneHref}
                    className="group inline-flex items-center justify-center gap-2.5 px-6 py-4 rounded-2xl bg-white text-ink-950 font-black text-sm shadow-lift hover:bg-brand-50 transition-all active:scale-[0.98]"
                  >
                    <PhoneCall className="w-4 h-4 text-brand-700" />
                    {BRAND.phoneDisplay}
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                  </a>
                  <a
                    href={BRAND.whatsappHref}
                    className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-white/10 hover:bg-white/15 text-white font-bold text-[13px] ring-1 ring-white/20 transition-colors"
                  >
                    <Send className="w-4 h-4" />
                    Message on WhatsApp
                  </a>
                  <p className="text-center text-[10.5px] text-brand-200/70">
                    Mon–Sat · 9:00 AM – 8:00 PM
                  </p>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ============================================================
          8 · FOOTER
          ============================================================ */}
      <footer className="bg-white border-t border-ink-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-8 gap-8">
            {/* Brand */}
            <div className="lg:col-span-4">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-glow">
                  <Zap className="w-4 h-4" fill="currentColor" />
                </span>
                <span className="leading-none">
                  <span className="block text-[15px] font-black tracking-tight text-ink-900 font-display">
                    {BRAND.name}
                  </span>
                  <span className="block text-[9.5px] text-brand-700 font-bold tracking-[0.16em] uppercase mt-0.5">
                    {BRAND.tagline}
                  </span>
                </span>
              </div>
              <p className="mt-4 text-[12.5px] text-ink-500 leading-relaxed max-w-md">
                OEM-sourced solar and water treatment systems with certified installation, subsidy filing
                and after-sales service across {BRAND.serviceArea}.
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                {[
                  { icon: Eye, label: 'ISO-grade components' },
                  { icon: Wrench, label: 'Certified technicians' },
                  { icon: ShieldCheck, label: 'Genuine warranty' },
                ].map(({ icon: Icon, label }) => (
                  <span
                    key={label}
                    className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold text-ink-600 bg-ink-50 ring-1 ring-ink-200/80 px-2.5 py-1.5 rounded-lg"
                  >
                    <Icon className="w-3 h-3 text-brand-600" />
                    {label}
                  </span>
                ))}
              </div>
            </div>

            {/* Catalog links */}
            <div className="lg:col-span-2">
              <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-900">Catalog</h3>
              <ul className="mt-4 space-y-2.5">
                {CATEGORIES.filter(c => c !== 'All').map(cat => (
                  <li key={cat}>
                    <button
                      onClick={() => scrollToCatalog(cat)}
                      className="text-[12.5px] text-ink-500 hover:text-brand-700 font-medium transition-colors cursor-pointer"
                    >
                      {cat}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Contact */}
            <div className="lg:col-span-2">
              <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-900">Get in touch</h3>
              <ul className="mt-4 space-y-3 text-[12.5px]">
                <li>
                  <a
                    href={BRAND.phoneHref}
                    className="inline-flex items-center gap-2 text-ink-600 hover:text-brand-700 font-semibold transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5 text-brand-600" />
                    {BRAND.phoneDisplay}
                  </a>
                </li>
                <li>
                  <a
                    href={BRAND.whatsappHref}
                    className="inline-flex items-center gap-2 text-ink-600 hover:text-brand-700 font-semibold transition-colors"
                  >
                    <Send className="w-3.5 h-3.5 text-brand-600" />
                    WhatsApp enquiry
                  </a>
                </li>
                <li className="inline-flex items-center gap-2 text-ink-500">
                  <MapPin className="w-3.5 h-3.5 text-brand-600" />
                  Tirupati · Chittoor · Nellore
                </li>
                <li>
                  <a
                    href="#catalog"
                    className="inline-flex items-center gap-2 text-ink-600 hover:text-brand-700 font-semibold transition-colors"
                  >
                    <Star className="w-3.5 h-3.5 text-brand-600" />
                    Verified reviews
                  </a>
                </li>
              </ul>
            </div>
          </div>

          {/* Institutional Trust Strip in Footer */}
          <div className="mt-10 pt-6 border-t border-ink-100 flex flex-col md:flex-row items-center justify-between gap-4">
            <span className="text-[11px] font-mono uppercase tracking-wider text-ink-500 flex items-center gap-1.5 shrink-0">
              <BadgeCheck className="w-3.5 h-3.5 text-emerald-600" />
              Institutional &amp; Government Deployments:
            </span>
            <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6">
              {INSTITUTIONAL_CLIENTS.map((inst) => (
                <div key={inst.name} className="flex items-center gap-2 group" title={inst.name}>
                  <span className="w-6 h-6 rounded-full bg-white p-0.5 flex items-center justify-center shadow-xs ring-1 ring-slate-200 shrink-0 overflow-hidden">
                    <img src={inst.logo} alt={inst.name} className="w-full h-full object-contain" />
                  </span>
                  <span className="text-ink-600 text-xs font-semibold group-hover:text-ink-900 transition-colors">
                    {inst.abbr}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 pt-6 border-t border-ink-200/80 flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-[11.5px] text-ink-400">
              © {new Date().getFullYear()} {BRAND.name}. All rights reserved.
            </p>
            <div className="flex items-center gap-5 text-[11.5px]">
              <a href="#catalog" className="text-ink-500 hover:text-ink-900 font-medium transition-colors">
                Catalog
              </a>
              <a href="#clients" className="text-ink-500 hover:text-ink-900 font-medium transition-colors">
                Clients
              </a>
              <a href="#reviews" className="text-ink-500 hover:text-ink-900 font-medium transition-colors">
                Reviews
              </a>
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 text-brand-700 font-bold hover:text-brand-800 transition-colors"
              >
                Staff &amp; Technician Terminal
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          </div>
        </div>
      </footer>

      {/* ============================================================
          9 · FLOATING CONTACT & SCROLL TO TOP
          ============================================================ */}
      <a
        href={BRAND.whatsappHref}
        aria-label="Chat with us on WhatsApp"
        className="fixed bottom-6 right-6 z-30 hidden md:inline-flex items-center gap-2.5 pl-3 pr-4 py-3 rounded-2xl bg-gradient-to-br from-brand-600 to-brand-800 text-white font-bold text-[12.5px] shadow-glow ring-1 ring-brand-400/40 hover:from-brand-500 hover:to-brand-700 transition-all hover:-translate-y-0.5 active:scale-[0.98]"
      >
        <span className="relative inline-flex items-center justify-center w-7 h-7 rounded-xl bg-white/15">
          <PhoneCall className="w-3.5 h-3.5" />
        </span>
        <span>Talk to an engineer</span>
      </a>

      {showScrollTop && (
        <button
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Scroll to top"
          className="fixed bottom-20 md:bottom-20 right-4 md:right-6 z-30 inline-flex items-center justify-center w-10 h-10 rounded-full bg-white text-slate-700 shadow-md border border-slate-200/80 hover:bg-slate-50 transition-all hover:scale-105 active:scale-95 cursor-pointer backdrop-blur-sm"
        >
          <ArrowUp className="w-4 h-4 text-slate-700" />
        </button>
      )}

      {/* ============================================================
          10 · INQUIRY MODAL
          ============================================================ */}
      {inquiryModal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Enquiry for ${inquiryModal.name}`}
        >
          <button
            aria-label="Close enquiry form"
            onClick={() => setInquiryModal(null)}
            className="absolute inset-0 bg-ink-950/70 backdrop-blur-sm cursor-default"
          />

          <div className="relative w-full sm:max-w-lg bg-white rounded-t-4xl sm:rounded-4xl shadow-2xl ring-1 ring-ink-200/80 overflow-hidden max-h-[92vh] overflow-y-auto">
            {/* Accent bar */}
            <div className={`h-1.5 bg-gradient-to-r ${inquiryModal.tile}`} />

            <button
              onClick={() => setInquiryModal(null)}
              aria-label="Close"
              className="absolute top-4 right-4 inline-flex items-center justify-center w-8 h-8 rounded-lg text-ink-400 hover:text-ink-900 hover:bg-ink-100 transition-colors cursor-pointer"
            >
              <X className="w-[18px] h-[18px]" />
            </button>

            {inquirySubmitted ? (
              <div className="px-6 py-14 text-center">
                <span className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-brand-100 text-brand-700 ring-1 ring-brand-200">
                  <CheckCircle2 className="w-7 h-7" />
                </span>
                <h3 className="font-display mt-4 text-lg font-black text-ink-900">Inquiry Received!</h3>
                <p className="mt-2 text-[12.5px] text-ink-500 max-w-xs mx-auto leading-relaxed">
                  Our engineering representative will call you within 2 hours with price and subsidy details.
                </p>
              </div>
            ) : (
              <div className="p-6">
                {/* Product summary */}
                <div className="flex items-start gap-4">
                  <span
                    className={`inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br ${inquiryModal.tile} ring-1 ring-black/5 shrink-0`}
                  >
                    <inquiryModal.icon className="w-7 h-7 text-white" strokeWidth={1.7} />
                  </span>
                  <div className="min-w-0">
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-brand-700">
                      <FileCheck2 className="w-3 h-3" />
                      Quick Quote Request
                    </span>
                    <h3 className="font-display mt-1.5 text-[16px] font-bold text-ink-900 leading-snug pr-8">
                      {inquiryModal.name}
                    </h3>
                    <div className="mt-1.5 flex items-baseline gap-2">
                      <span className="font-display text-xl font-black text-ink-900">
                        ₹{inr(inquiryModal.price)}
                      </span>
                      <span className="text-[12px] text-ink-400 line-through">₹{inr(inquiryModal.mrp)}</span>
                      <span className="text-[11px] font-bold text-brand-700 bg-brand-50 ring-1 ring-brand-100 px-1.5 py-0.5 rounded">
                        {inquiryModal.discount}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-5 h-px bg-ink-100" />

                <form onSubmit={handleInquirySubmit} className="mt-5 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="inq-name" className="block text-[11.5px] font-bold text-ink-700 mb-1.5">
                        Your Full Name <span className="text-rose-500">*</span>
                      </label>
                      <input
                        id="inq-name"
                        required
                        type="text"
                        placeholder="e.g. Ramesh Reddy"
                        value={inquiryForm.name}
                        onChange={(e) => setInquiryForm({ ...inquiryForm, name: e.target.value })}
                        className="w-full text-[12.5px] px-3.5 py-2.5 rounded-xl ring-1 ring-ink-200 bg-white placeholder:text-ink-400 focus:outline-none focus:ring-2 focus:ring-brand-600 transition-shadow"
                      />
                    </div>
                    <div>
                      <label htmlFor="inq-phone" className="block text-[11.5px] font-bold text-ink-700 mb-1.5">
                        Phone Number <span className="text-rose-500">*</span>
                      </label>
                      <input
                        id="inq-phone"
                        required
                        type="tel"
                        placeholder="+91 98765 43210"
                        value={inquiryForm.phone}
                        onChange={(e) => setInquiryForm({ ...inquiryForm, phone: e.target.value })}
                        className="w-full text-[12.5px] px-3.5 py-2.5 rounded-xl ring-1 ring-ink-200 bg-white placeholder:text-ink-400 focus:outline-none focus:ring-2 focus:ring-brand-600 transition-shadow"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="inq-area" className="block text-[11.5px] font-bold text-ink-700 mb-1.5">
                      Installation Town / Area
                    </label>
                    <input
                      id="inq-area"
                      type="text"
                      placeholder="e.g. Tirupati / Nellore / Chittoor"
                      value={inquiryForm.address}
                      onChange={(e) => setInquiryForm({ ...inquiryForm, address: e.target.value })}
                      className="w-full text-[12.5px] px-3.5 py-2.5 rounded-xl ring-1 ring-ink-200 bg-white placeholder:text-ink-400 focus:outline-none focus:ring-2 focus:ring-brand-600 transition-shadow"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-xl bg-gradient-to-br from-brand-600 to-brand-800 hover:from-brand-500 hover:to-brand-700 text-white font-black text-[13px] shadow-glow transition-all active:scale-[0.98] cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    Submit Free Quote Request
                  </button>

                  <p className="text-center text-[10.5px] text-ink-400">
                    No obligation · No advance payment · Engineer calls within 2 hours
                  </p>
                </form>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ============================================================
          6 · MOBILE STICKY CONVERSION BAR (visible on mobile only)
          ============================================================ */}
      <div className="fixed bottom-0 inset-x-0 z-40 md:hidden bg-white/95 backdrop-blur-xl border-t border-ink-200/90 p-2.5 shadow-2xl safe-area-bottom">
        <div className="flex items-center gap-2">
          <a
            href={`https://wa.me/919440012345?text=${encodeURIComponent('Hi Renewable Energies, I want to get a quote / consultation for Solar / Water Softener.')}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm transition-all active:scale-[0.98]"
          >
            <MessageSquare className="w-4 h-4 fill-white" />
            WhatsApp Quote
          </a>
          <a
            href={BRAND.phoneHref}
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-ink-950 hover:bg-ink-800 text-white font-bold text-xs shadow-sm transition-all active:scale-[0.98]"
          >
            <PhoneCall className="w-4 h-4 text-brand-300" />
            Call Engineer
          </a>
        </div>
      </div>
    </div>
  )
}
