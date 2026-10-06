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
} from 'lucide-react'
import {
  BRAND, CATALOG, CATEGORIES, CLIENTS, INITIAL_REVIEWS,
  HERO_HIGHLIGHTS, HERO_STATS, SOLAR_CALCULATOR_TIERS,
  type Category, type CatalogProduct, type ReviewItem, type SolarTier,
} from '@/lib/homeData'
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

/* ============================================================
   PAGE
   ============================================================ */

export default function HomePage() {
  const [reviews, setReviews] = useState<ReviewItem[]>(INITIAL_REVIEWS)
  const [selectedCategory, setSelectedCategory] = useState<Category>('All')
  const [selectedTier, setSelectedTier] = useState<SolarTier>(SOLAR_CALCULATOR_TIERS[1])
  const [inquiryModal, setInquiryModal] = useState<CatalogProduct | null>(null)
  const [inquiryForm, setInquiryForm] = useState({ name: '', phone: '', address: '' })
  const [inquirySubmitted, setInquirySubmitted] = useState(false)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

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

  /* Condense the header once the user leaves the hero */
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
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
    document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const filteredCatalog = useMemo(
    () => (selectedCategory === 'All' ? CATALOG : CATALOG.filter(p => p.category === selectedCategory)),
    [selectedCategory]
  )

  const avgRating = (reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length).toFixed(1)

  /* Rating distribution for the reviews summary */
  const distribution = useMemo(() => {
    const buckets = [5, 4, 3, 2, 1].map(star => ({
      star,
      count: reviews.filter(r => Math.round(r.rating) === star).length,
    }))
    return buckets.map(b => ({ ...b, pct: reviews.length ? (b.count / reviews.length) * 100 : 0 }))
  }, [reviews])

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
              <span className="relative w-9 h-9 rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center text-white shadow-glow ring-1 ring-brand-900/10 transition-transform group-hover:scale-105">
                <Zap className="w-[18px] h-[18px]" fill="currentColor" />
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
                { label: 'Catalog', cat: 'All' as Category },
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
          3 · HERO
          ============================================================ */}
      <section className="relative overflow-hidden bg-ink-950 text-white">
        {/* Layered ambient background */}
        <div className="absolute inset-0 bg-gradient-to-br from-ink-950 via-brand-950 to-ink-950" aria-hidden />
        <div className="absolute inset-0 bg-grid opacity-[0.35]" aria-hidden />
        <div
          className="absolute -top-32 -left-24 w-[34rem] h-[34rem] rounded-full bg-brand-500/25 blur-[110px] animate-orb"
          aria-hidden
        />
        <div
          className="absolute top-10 right-0 w-[30rem] h-[30rem] rounded-full bg-lagoon-500/20 blur-[120px] animate-orb-slow"
          aria-hidden
        />
        <div
          className="absolute bottom-0 left-1/3 w-[26rem] h-[26rem] rounded-full bg-solar-500/10 blur-[120px]"
          aria-hidden
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-18 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
            {/* Copy */}
            <div className="lg:col-span-7">
              <Reveal>
                <div className="inline-flex items-center gap-2 rounded-full bg-white/[0.07] backdrop-blur-md ring-1 ring-white/15 pl-1.5 pr-3.5 py-1.5">
                  <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-gradient-to-br from-solar-400 to-amber-500 text-amber-950">
                    <Sparkles className="w-3.5 h-3.5" />
                  </span>
                  <span className="text-[11.5px] font-semibold text-brand-100">
                    Direct OEM Sourcing: HM · ORG · Pentair
                  </span>
                </div>
              </Reveal>

              <Reveal delay={80}>
                <h1 className="font-display mt-6 text-[2.1rem] leading-[1.08] sm:text-5xl lg:text-[3.5rem] font-black tracking-tight text-white">
                  Cut Electricity Bills by{' '}
                  <span className="bg-gradient-to-br from-brand-200 via-emerald-300 to-lagoon-500 bg-clip-text text-transparent">
                    90%
                  </span>
                  {' '}
                  <span className="whitespace-nowrap">Zero Limescale</span> on Hard Water.
                </h1>
              </Reveal>

              <Reveal delay={160}>
                <p className="mt-6 text-[15px] sm:text-base text-ink-300 max-w-2xl leading-relaxed">
                  Premium solar rooftop systems and automatic water softeners for homes, clinics, hotels, and farms.
                  Free doorstep inspection, genuine warranty, and certified on-site technician service.
                </p>
              </Reveal>

              {/* CTA row */}
              <Reveal delay={240}>
                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <a
                    href="#catalog"
                    className="group inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white text-ink-950 font-bold text-sm shadow-lift hover:bg-brand-50 transition-all active:scale-[0.98]"
                  >
                    Explore Product Catalog
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                  </a>
                  <a
                    href={BRAND.whatsappHref}
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-sm ring-1 ring-brand-400/40 transition-all active:scale-[0.98] shadow-glow"
                  >
                    <PhoneCall className="w-4 h-4" />
                    Free Site Survey
                  </a>
                  <a
                    href="#clients"
                    className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl text-brand-100 hover:text-white font-semibold text-sm ring-1 ring-white/15 hover:ring-white/30 hover:bg-white/5 transition-all"
                  >
                    View 85+ Commercial Clients
                  </a>
                </div>
              </Reveal>

              {/* Micro trust row */}
              <Reveal delay={320}>
                <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-3 text-[12px] text-ink-400">
                  <span className="inline-flex items-center gap-2">
                    <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-brand-500/15 text-brand-300 ring-1 ring-brand-400/25">
                      <Check className="w-3 h-3" />
                    </span>
                    MNRE-empanelled installation
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-brand-500/15 text-brand-300 ring-1 ring-brand-400/25">
                      <Check className="w-3 h-3" />
                    </span>
                    Net-metering paperwork handled
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-brand-500/15 text-brand-300 ring-1 ring-brand-400/25">
                      <Check className="w-3 h-3" />
                    </span>
                    Subsidy filing assistance
                  </span>
                </div>
              </Reveal>
            </div>

            {/* Results panel: Interactive Solar & Bill Savings Calculator */}
            <div className="lg:col-span-5">
              <Reveal delay={200}>
                <div className="relative">
                  <div
                    className="absolute -inset-4 rounded-[2rem] bg-gradient-to-br from-brand-500/20 to-lagoon-500/10 blur-2xl"
                    aria-hidden
                  />
                  <div className="relative rounded-3xl bg-white/[0.08] backdrop-blur-xl ring-1 ring-white/15 p-5 sm:p-6 shadow-lift">
                    {/* Header */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="w-7 h-7 rounded-lg bg-solar-400/20 text-solar-300 ring-1 ring-solar-400/30 flex items-center justify-center">
                          <Calculator className="w-4 h-4" />
                        </span>
                        <div>
                          <span className="text-[12px] font-bold text-white block leading-tight">
                            Solar Savings Calculator
                          </span>
                          <span className="text-[10px] text-brand-300 font-medium">
                            PM Surya Ghar Subsidy
                          </span>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1.5 text-[10px] font-bold text-solar-300 bg-solar-400/10 ring-1 ring-solar-400/30 px-2 py-0.5 rounded-full">
                        <Award className="w-3 h-3" />
                        Up to ₹78k Govt Subsidy
                      </span>
                    </div>

                    {/* Step 1: Select monthly bill */}
                    <div className="mt-4">
                      <label className="text-[11px] font-semibold uppercase tracking-wider text-ink-300 block mb-2">
                        1. Select your monthly electricity bill:
                      </label>
                      <div className="grid grid-cols-3 gap-1.5">
                        {SOLAR_CALCULATOR_TIERS.map(tier => {
                          const active = selectedTier.id === tier.id
                          return (
                            <button
                              key={tier.id}
                              type="button"
                              onClick={() => setSelectedTier(tier)}
                              className={`relative p-2.5 rounded-xl text-left transition-all cursor-pointer ${
                                active
                                  ? 'bg-gradient-to-br from-brand-600 to-brand-700 text-white ring-2 ring-brand-300 shadow-glow'
                                  : 'bg-white/[0.05] hover:bg-white/[0.1] text-ink-300 ring-1 ring-white/10'
                              }`}
                            >
                              {tier.badge && (
                                <span className="absolute -top-2 right-1.5 bg-solar-400 text-amber-950 font-black text-[8px] uppercase tracking-wider px-1.5 py-0.5 rounded-full shadow">
                                  {tier.badge}
                                </span>
                              )}
                              <span className="block text-[11px] font-bold">{tier.label}</span>
                              <span className="block text-[9.5px] opacity-75 truncate">{tier.range}</span>
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    {/* Dynamic Results Card */}
                    <div className="mt-4 rounded-2xl bg-ink-950/60 ring-1 ring-white/10 p-3.5 space-y-3">
                      {/* Recommended setup & Subsidy */}
                      <div className="flex items-center justify-between pb-2 border-b border-white/10">
                        <div>
                          <span className="text-[10px] uppercase tracking-wider font-semibold text-ink-400 block">Recommended System</span>
                          <span className="text-sm font-black text-white">{selectedTier.systemSize}</span>
                        </div>
                        <div className="text-right">
                          <span className="text-[10px] uppercase tracking-wider font-semibold text-emerald-400 block">Govt Subsidy (DBT)</span>
                          <span className="text-sm font-black text-emerald-300">₹{inr(selectedTier.subsidy)}</span>
                        </div>
                      </div>

                      {/* Bill comparison */}
                      <div className="grid grid-cols-2 gap-2">
                        <div className="rounded-xl bg-white/[0.04] p-2.5">
                          <span className="text-[10px] uppercase tracking-wider text-ink-400 font-semibold block">Old Monthly Bill</span>
                          <span className="text-lg font-black text-ink-300 line-through decoration-rose-400/80 decoration-2">{selectedTier.oldBill}</span>
                        </div>
                        <div className="rounded-xl bg-brand-500/15 ring-1 ring-brand-400/30 p-2.5">
                          <span className="text-[10px] uppercase tracking-wider text-brand-300 font-semibold block">New Monthly Bill</span>
                          <span className="text-lg font-black text-white">{selectedTier.newBill}</span>
                        </div>
                      </div>

                      {/* 5-year savings */}
                      <div className="flex items-center justify-between pt-1 text-[11.5px]">
                        <span className="text-ink-300">Estimated 5-Year Net Savings:</span>
                        <span className="font-display font-black text-solar-300 text-sm">{selectedTier.fiveYearSavings}</span>
                      </div>
                    </div>

                    {/* CTA button */}
                    <button
                      type="button"
                      onClick={() => {
                        const solarProduct = CATALOG.find(p => p.category === 'Solar Systems') || CATALOG[0]
                        setInquiryModal(solarProduct)
                      }}
                      className="mt-4 w-full py-3 px-4 rounded-xl bg-gradient-to-r from-solar-400 to-amber-500 hover:from-solar-300 hover:to-amber-400 text-amber-950 font-black text-[12.5px] shadow-glow flex items-center justify-center gap-2 transition-all active:scale-[0.98] cursor-pointer"
                    >
                      <Sparkles className="w-4 h-4" />
                      Claim ₹{inr(selectedTier.subsidy)} Subsidy &amp; Book Free Survey
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <p className="mt-2 text-center text-[10px] text-ink-400">
                      ⚡ Free site measurement in 24 hours · MNRE registered engineers
                    </p>
                  </div>
                </div>
              </Reveal>
            </div>
          </div>
        </div>

        {/* Stats band */}
        <div className="relative border-t border-white/10 bg-ink-950/60 backdrop-blur-sm">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <dl className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-white/10">
              {HERO_STATS.map((stat, i) => (
                <Reveal key={stat.label} delay={i * 90}>
                  <div className={`py-6 sm:py-7 ${i > 0 ? 'sm:pl-8' : ''} ${i < HERO_STATS.length - 1 ? 'sm:pr-8' : ''}`}>
                    <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-400">
                      {stat.label}
                    </dt>
                    <dd className="font-display mt-1.5 text-3xl font-black text-white tracking-tight">
                      {stat.value}
                    </dd>
                  </div>
                </Reveal>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* ============================================================
          3.5 · HARD WATER PROBLEM VS SOLUTION
          ============================================================ */}
      <section className="relative bg-white py-16 sm:py-20 border-b border-ink-100 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="max-w-3xl mx-auto text-center">
              <SectionLabel icon={Droplets}>Borewell Water Solutions</SectionLabel>
              <h2 className="font-display mt-3 text-3xl sm:text-4xl font-black tracking-tight text-ink-900">
                Hard Water vs. Pure Soft Water
              </h2>
              <p className="mt-3 text-sm sm:text-base text-ink-500 leading-relaxed">
                Most borewells in Rayalaseema &amp; South India exceed 800+ PPM hardness, causing heavy limescale,
                hair fall, and ruining expensive geysers. Here is what changes the day an automatic softener is installed:
              </p>
            </div>
          </Reveal>

          {/* Comparison Cards Grid */}
          <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8 max-w-5xl mx-auto">
            {/* 🔴 Left: Raw Borewell Water */}
            <Reveal delay={80}>
              <div className="h-full rounded-3xl bg-rose-50/40 border-2 border-rose-200/80 p-6 sm:p-7 flex flex-col justify-between shadow-soft hover:shadow-card transition-shadow">
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-1.5 text-xs font-black text-rose-700 bg-rose-100/90 px-3 py-1 rounded-full uppercase tracking-wider">
                      <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                      Without Softener (Raw Water)
                    </span>
                    <span className="text-[11px] font-bold text-rose-600">800+ PPM Hardness</span>
                  </div>

                  <h3 className="font-display text-xl font-black text-ink-900 mt-4 leading-snug">
                    Severe limescale &amp; recurring damage
                  </h3>
                  <p className="text-xs text-ink-500 mt-1">
                    What happens to your home and health with untreated groundwater:
                  </p>

                  <ul className="mt-5 space-y-3.5">
                    {[
                      'Thick chalky white scale stains on chrome taps, showerheads & designer tiles',
                      'Geyser heating coils burn out every 18–24 months (recurring ₹3,500 repair)',
                      'Dry frizzy hair, dandruff, itchy skin & 50% more soap and shampoo wasted',
                      'Chokes expensive RO membranes and ruins solar water heater copper tubes',
                    ].map((point, pi) => (
                      <li key={pi} className="flex items-start gap-2.5 text-[12.5px] text-ink-700 leading-snug">
                        <span className="w-5 h-5 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center shrink-0 mt-0.5 font-bold text-xs">
                          ✕
                        </span>
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-7 pt-4 border-t border-rose-200/60 flex items-center justify-between text-xs text-rose-700 font-bold">
                  <span>Annual repair &amp; replacement cost:</span>
                  <span className="font-mono text-sm font-black text-rose-800">~₹18,000 – ₹25,000/yr</span>
                </div>
              </div>
            </Reveal>

            {/* 🟢 Right: Treated Soft Water */}
            <Reveal delay={160}>
              <div className="h-full rounded-3xl bg-emerald-50/50 border-2 border-emerald-300 p-6 sm:p-7 flex flex-col justify-between shadow-card ring-1 ring-emerald-500/20 hover:shadow-lift transition-shadow relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-200/30 blur-2xl rounded-full pointer-events-none" />
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-1.5 text-xs font-black text-emerald-800 bg-emerald-100 px-3 py-1 rounded-full uppercase tracking-wider">
                      <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                      With HM / Pentair Softener
                    </span>
                    <span className="text-[11px] font-bold text-emerald-700">0 GPG (Pure Soft)</span>
                  </div>

                  <h3 className="font-display text-xl font-black text-ink-900 mt-4 leading-snug">
                    Complete scale-free protection
                  </h3>
                  <p className="text-xs text-ink-500 mt-1">
                    Immediate benefits delivered across all bathrooms &amp; kitchen:
                  </p>

                  <ul className="mt-5 space-y-3.5">
                    {[
                      '100% scale-free, sparkling taps, mirrors & Italian tiles forever',
                      'Geysers, washing machines & dishwashers last 3x longer with zero coil burnout',
                      'Silky soft water for bathing — promotes healthy, dandruff-free hair',
                      'Zero limescale in plumbing lines — full water pressure in all showers',
                    ].map((point, pi) => (
                      <li key={pi} className="flex items-start gap-2.5 text-[12.5px] text-ink-800 leading-snug">
                        <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5 font-bold text-xs">
                          ✓
                        </span>
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-7 pt-4 border-t border-emerald-200 flex items-center justify-between text-xs text-emerald-800 font-bold">
                  <span>Net plumbing savings over 5 years:</span>
                  <span className="font-mono text-sm font-black text-emerald-900">₹90,000+ Saved</span>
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
          4 · CATALOG
          ============================================================ */}
      <section id="catalog" className="relative bg-ink-50/60 scroll-mt-20">
        <div className="absolute inset-x-0 top-0 h-72 bg-grid-ink opacity-60 [mask-image:linear-gradient(to_bottom,black,transparent)]" aria-hidden />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
          {/* Section head */}
          <Reveal>
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
              <div className="max-w-2xl">
                <SectionLabel icon={ShoppingBag}>Store Catalog</SectionLabel>
                <h2 className="font-display mt-3 text-3xl sm:text-4xl font-black tracking-tight text-ink-900">
                  Featured Systems &amp; Equipment
                </h2>
                <p className="mt-3 text-sm text-ink-500 leading-relaxed">
                  OEM-sourced solar arrays, softeners and purifiers — priced for direct installation with
                  subsidy paperwork handled end to end.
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

          {/* Category filter */}
          <Reveal delay={80}>
            <div className="mt-8 flex flex-wrap items-center gap-2">
              {CATEGORIES.map(cat => {
                const active = selectedCategory === cat
                const count = cat === 'All' ? CATALOG.length : CATALOG.filter(p => p.category === cat).length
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
          </Reveal>

          {/* Product grid */}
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

          {/* Category showcase strip */}
          <Reveal delay={120}>
            <div className="mt-12 rounded-3xl bg-white ring-1 ring-ink-200/80 shadow-soft p-2">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-1">
                {CATEGORIES.filter(c => c !== 'All').map(cat => {
                  const Icon = CATEGORY_ICONS[cat] ?? Sun
                  const count = CATALOG.filter(p => p.category === cat).length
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

          {/* Marquee of client names */}
          <div className="marquee-wrap relative mt-8 marquee-mask overflow-hidden">
            <div className="marquee-track flex w-max items-center gap-10">
              {[...CLIENTS, ...CLIENTS].map((c, i) => (
                <span
                  key={`${c.name}-${i}`}
                  className="flex items-center gap-2.5 text-[13px] font-semibold text-ink-400 whitespace-nowrap"
                >
                  <c.icon className="w-4 h-4 text-brand-400/80 shrink-0" />
                  {c.name}
                  <span className="text-ink-700">·</span>
                  <span className="text-[11px] text-ink-500">{c.location}</span>
                </span>
              ))}
            </div>
          </div>

          {/* Client cards */}
          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {CLIENTS.map((client, i) => {
              const Icon = client.icon
              return (
                <Reveal key={client.name} delay={(i % 3) * 90}>
                  <article className="group h-full flex flex-col rounded-3xl bg-white/[0.035] ring-1 ring-white/10 p-5 backdrop-blur-sm hover:bg-white/[0.06] hover:ring-brand-400/40 transition-all duration-300">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`inline-flex items-center justify-center w-10 h-10 rounded-2xl ring-1 shrink-0 ${client.tint}`}
                        >
                          <Icon className="w-5 h-5" strokeWidth={1.8} />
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

                    <h3 className="mt-4 text-[14.5px] font-bold text-white leading-snug">{client.name}</h3>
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
      </section>

      {/* ============================================================
          6 · REVIEWS
          ============================================================ */}
      <section id="reviews" className="relative bg-white py-16 sm:py-20 scroll-mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            {/* Summary column */}
            <div className="lg:col-span-4">
              <Reveal>
                <SectionLabel icon={ShieldCheck}>Verified On-Site Customer Reviews</SectionLabel>
                <h2 className="font-display mt-3 text-3xl sm:text-4xl font-black tracking-tight text-ink-900">
                  What Real Customers Say
                </h2>
                <p className="mt-3 text-sm text-ink-500 leading-relaxed">
                  Collected digitally on-site by our field service technicians after completing work —
                  every review tied to a signed-off job.
                </p>

                {/* Rating summary card */}
                <div className="mt-7 rounded-3xl bg-ink-50 ring-1 ring-ink-200/80 p-6 shadow-soft">
                  <div className="flex items-center gap-4">
                    <div className="text-center">
                      <p className="font-display text-5xl font-black text-ink-900 leading-none">{avgRating}</p>
                      <div className="mt-2 flex justify-center">
                        <Stars rating={Number(avgRating)} size={14} />
                      </div>
                    </div>
                    <div className="flex-1 space-y-1.5">
                      {distribution.map(({ star, pct }) => (
                        <div key={star} className="flex items-center gap-2">
                          <span className="text-[10.5px] font-bold text-ink-500 w-3">{star}</span>
                          <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400 shrink-0" />
                          <span className="flex-1 h-1.5 rounded-full bg-ink-200/80 overflow-hidden">
                            <span
                              className="block h-full rounded-full bg-gradient-to-r from-amber-400 to-amber-500"
                              style={{ width: `${pct}%` }}
                            />
                          </span>
                          <span className="text-[10px] text-ink-400 w-7 text-right">
                            {Math.round(pct)}%
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="mt-5 pt-4 border-t border-ink-200/80 grid grid-cols-2 gap-3">
                    <div>
                      <p className="font-display text-xl font-black text-ink-900">{reviews.length}</p>
                      <p className="text-[10.5px] text-ink-500 font-semibold">Verified sign-offs</p>
                    </div>
                    <div>
                      <p className="font-display text-xl font-black text-ink-900">100%</p>
                      <p className="text-[10.5px] text-ink-500 font-semibold">On-site collected</p>
                    </div>
                  </div>
                </div>
              </Reveal>
            </div>

            {/* Review cards */}
            <div className="lg:col-span-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {reviews.map((r, i) => (
                  <Reveal key={r.id} delay={(i % 2) * 90}>
                    <article className="group h-full flex flex-col rounded-3xl bg-white ring-1 ring-ink-200/80 p-6 shadow-card hover:shadow-lift hover:ring-brand-300/60 transition-all duration-300">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <span className="inline-flex items-center justify-center w-10 h-10 rounded-2xl bg-gradient-to-br from-brand-600 to-brand-800 text-white text-[12px] font-black ring-1 ring-brand-900/10 shrink-0">
                            {r.customer_name
                              .replace(/^(Dr|Mr|Mrs|Ms)\.?\s+/i, '')
                              .split(' ')
                              .filter(Boolean)
                              .slice(0, 2)
                              .map(w => w[0])
                              .join('')
                              .toUpperCase()}
                          </span>
                          <div className="min-w-0">
                            <p className="text-[13px] font-bold text-ink-900 leading-tight truncate">
                              {r.customer_name}
                            </p>
                            <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-brand-700 mt-0.5">
                              <CheckCircle2 className="w-3 h-3" />
                              Verified Customer
                            </span>
                          </div>
                        </div>
                        <Stars rating={r.rating} size={12} />
                      </div>

                      <p className="mt-4 text-[12.5px] text-ink-600 leading-relaxed flex-1">
                        &ldquo;{r.review_text}&rdquo;
                      </p>

                      <div className="mt-5 pt-4 border-t border-ink-100 flex items-center justify-between text-[10.5px]">
                        <span className="inline-flex items-center gap-1.5 text-ink-400 font-medium">
                          <Clock className="w-3 h-3" />
                          {new Date(r.created_at).toLocaleDateString('en-IN', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-ink-500 bg-ink-50 ring-1 ring-ink-200/70 px-2 py-1 rounded-lg font-semibold">
                          <FileCheck2 className="w-3 h-3 text-brand-600" />
                          Technician Sign-off
                        </span>
                      </div>
                    </article>
                  </Reveal>
                ))}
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

          <div className="mt-10 pt-6 border-t border-ink-200/80 flex flex-col sm:flex-row items-center justify-between gap-4">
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
          9 · FLOATING CONTACT
          ============================================================ */}
      <a
        href={BRAND.whatsappHref}
        aria-label="Chat with us on WhatsApp"
        className="fixed bottom-5 right-5 z-30 inline-flex items-center gap-2.5 pl-3 pr-4 py-3 rounded-2xl bg-gradient-to-br from-brand-600 to-brand-800 text-white font-bold text-[12.5px] shadow-glow ring-1 ring-brand-400/40 hover:from-brand-500 hover:to-brand-700 transition-all hover:-translate-y-0.5 active:scale-[0.98]"
      >
        <span className="relative inline-flex items-center justify-center w-7 h-7 rounded-xl bg-white/15">
          <PhoneCall className="w-3.5 h-3.5" />
        </span>
        <span className="hidden sm:inline">Talk to an engineer</span>
        <span className="sm:hidden">Call</span>
      </a>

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
