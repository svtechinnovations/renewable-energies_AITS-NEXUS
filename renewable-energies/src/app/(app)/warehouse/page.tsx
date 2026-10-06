'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/lib/AuthContext'
import { formatCurrency, formatNumber, cn } from '@/lib/utils'
import { Warehouse, Package, TrendingUp, IndianRupee, Search } from 'lucide-react'
import VisualChart from '@/components/charts/VisualChart'

export default function WarehousePage() {
  const { supabase } = useAuth()
  const [products, setProducts] = useState<any[]>([])
  const [salesRevenue, setSalesRevenue] = useState(0)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('All')

  useEffect(() => {
    async function load() {
      const thisMonthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0]
      const [{ data: prods }, { data: sales }] = await Promise.all([
        supabase.from('products').select('*, company:companies(name)').eq('is_archived', false).order('name'),
        supabase.from('sales').select('total_amount').gte('sale_date', thisMonthStart),
      ])
      setProducts(prods ?? [])
      setSalesRevenue(sales?.reduce((s, x) => s + (x.total_amount ?? 0), 0) ?? 0)
      setLoading(false)
    }
    load()
  }, [])

  const categories = ['All', ...Array.from(new Set(products.map((p: any) => p.category)))]
  const filtered = products.filter((p: any) => {
    const matchSearch = p.name.toLowerCase().includes(search.toLowerCase()) || (p.company?.name ?? '').toLowerCase().includes(search.toLowerCase())
    return matchSearch && (categoryFilter === 'All' || p.category === categoryFilter)
  })

  const totalStockValue = products.reduce((s, p) => s + ((p.total_quantity - p.sold_quantity) * p.selling_price), 0)
  const outOfStock = products.filter(p => p.total_quantity - p.sold_quantity === 0).length
  const lowStock = products.filter(p => { const a = p.total_quantity - p.sold_quantity; return a > 0 && a <= 5 }).length

  if (loading) return (
    <div className="space-y-5 fade-in">
      <div className="h-8 w-48 bg-slate-100 rounded-lg animate-pulse" />
      <div className="grid grid-cols-4 gap-4">{[...Array(4)].map((_, i) => <div key={i} className="card h-24 animate-pulse bg-slate-50" />)}</div>
    </div>
  )

  return (
    <div className="space-y-6 fade-in">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Warehouse Overview</h1>
          <p className="text-sm text-slate-500 mt-0.5">Main Warehouse · Primary Location</p>
        </div>
        <div className="flex items-center gap-2 bg-green-50 text-green-700 px-3 py-1.5 rounded-lg text-sm font-medium">
          <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
          Active
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[
          { icon: <Package className="w-4 h-4 text-green-600" />, bg: 'bg-green-50', value: formatNumber(products.length), label: 'Total Products' },
          { icon: <IndianRupee className="w-4 h-4 text-blue-600" />, bg: 'bg-blue-50', value: formatCurrency(totalStockValue), label: 'Stock Value' },
          { icon: <TrendingUp className="w-4 h-4 text-emerald-600" />, bg: 'bg-emerald-50', value: formatCurrency(salesRevenue), label: 'Revenue This Month' },
          { icon: <Warehouse className="w-4 h-4 text-red-500" />, bg: 'bg-red-50', value: outOfStock, label: 'Out of Stock', extra: lowStock > 0 ? `+${lowStock} low` : null },
        ].map(({ icon, bg, value, label, extra }) => (
          <div key={label} className="card p-3.5 sm:p-5">
            <div className={cn('w-7 h-7 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center mb-2 sm:mb-3', bg)}>{icon}</div>
            <div className="flex items-baseline gap-1.5 flex-wrap">
              <p className="text-lg sm:text-2xl font-semibold text-slate-900 font-mono tabular-nums truncate">{value}</p>
              {extra && <p className="text-[11px] sm:text-sm text-orange-500 shrink-0">{extra}</p>}
            </div>
            <p className="text-[11px] sm:text-xs text-slate-400 mt-0.5 truncate">{label}</p>
          </div>
        ))}
      </div>

      {/* Inventory analytics — derived from the products already loaded */}
      <div className="grid gap-4 grid-cols-1 xl:grid-cols-3">
        <VisualChart
          type="doughnut"
          title="Available Stock by Category"
          description="Units ready to sell, per category"
          labels={categories.filter((c: string) => c !== 'All')}
          series={[{
            label: 'Available',
            values: categories
              .filter((c: string) => c !== 'All')
              .map((cat: string) => products
                .filter((p: any) => p.category === cat)
                .reduce((s, p) => s + Math.max(0, p.total_quantity - p.sold_quantity), 0)),
            color: '#34d399',
          }]}
          height={150}
          showValuesList
        />
        <div className="xl:col-span-2">
          <VisualChart
            type="bar"
            title="Received vs Sold"
            description="Throughput by category"
            labels={categories.filter((c: string) => c !== 'All')}
            series={[
              {
                label: 'Received',
                values: categories.filter((c: string) => c !== 'All').map((cat: string) =>
                  products.filter((p: any) => p.category === cat).reduce((s, p) => s + p.total_quantity, 0)),
                color: '#60a5fa',
              },
              {
                label: 'Sold',
                values: categories.filter((c: string) => c !== 'All').map((cat: string) =>
                  products.filter((p: any) => p.category === cat).reduce((s, p) => s + p.sold_quantity, 0)),
                color: '#34d399',
              },
            ]}
            height={150}
          />
        </div>
      </div>

      {/* Category breakdown — click a card to filter the list below */}
      <div className="card p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
          <h2 className="text-sm font-semibold text-slate-900">Stock by Category</h2>
          <p className="text-xs text-slate-400">
            {products.length} products · click a category to filter below
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          {categories.filter(c => c !== 'All').map((cat: any) => {
            const catProducts = products.filter((p: any) => p.category === cat)
            const received = catProducts.reduce((s, p) => s + p.total_quantity, 0)
            const sold = catProducts.reduce((s, p) => s + p.sold_quantity, 0)
            const available = received - sold
            const pct = received > 0 ? Math.round((available / received) * 100) : 0

            // One plain-language label per state, so no colour-guessing is needed
            const status =
              received === 0 ? { label: 'Not yet received', cls: 'bg-slate-100 text-slate-600' }
              : available === 0 ? { label: 'Out of stock', cls: 'bg-red-100 text-red-700' }
              : available <= 5 ? { label: 'Low stock', cls: 'bg-orange-100 text-orange-700' }
              : pct <= 20 ? { label: 'Running low', cls: 'bg-amber-100 text-amber-700' }
              : { label: 'Healthy', cls: 'bg-emerald-100 text-emerald-700' }

            const barColor =
              available === 0 ? 'bg-red-400'
              : available <= 5 || pct <= 20 ? 'bg-amber-400'
              : 'bg-emerald-500'

            const isActive = categoryFilter === cat

            return (
              <div
                key={String(cat)}
                role="button"
                tabIndex={0}
                aria-pressed={isActive}
                onClick={() => setCategoryFilter(isActive ? 'All' : cat)}
                onKeyDown={e => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    setCategoryFilter(isActive ? 'All' : cat)
                  }
                }}
                className={cn(
                  'rounded-xl border p-4 text-left transition-all cursor-pointer hover:shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-green-400',
                  isActive ? 'border-green-400 bg-green-50/50 ring-1 ring-green-300' : 'border-slate-200 bg-white hover:border-slate-300'
                )}
              >
                {/* 1 — what category, and is it fine? */}
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-900 leading-tight">{String(cat)}</p>
                  <span className={cn('text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0', status.cls)}>
                    {status.label}
                  </span>
                </div>

                {/* 2 — the one number that matters */}
                <p className="mt-3 text-3xl font-bold text-slate-900 leading-none">
                  {formatNumber(available)}
                </p>
                <p className="text-xs text-slate-500 mt-1">units available right now</p>

                {/* 3 — how full is the shelf (left = sold, right = available) */}
                <div className="mt-3.5 flex items-center gap-2">
                  <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden flex">
                    <div className="h-full bg-slate-300" style={{ width: `${100 - pct}%` }} />
                    <div className={cn('h-full', barColor)} style={{ width: `${pct}%` }} />
                  </div>
                  <span className="text-xs font-semibold text-slate-600 tabular-nums w-9 text-right">
                    {pct}%
                  </span>
                </div>

                {/* 4 — the raw counts behind the numbers above */}
                <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="text-slate-500">
                    <strong className="text-slate-800 font-semibold">{formatNumber(sold)}</strong> sold
                  </span>
                  <span className="text-slate-500">
                    of <strong className="text-slate-800 font-semibold">{formatNumber(received)}</strong> received
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Search + which category is showing */}
      <div className="card p-4 flex flex-col sm:flex-row gap-3 sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search products..."
            className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-lg bg-slate-50 focus:bg-white focus:border-green-400 outline-none" />
        </div>
        {categoryFilter !== 'All' && (
          <div className="flex items-center gap-2 text-xs shrink-0">
            <span className="text-slate-400">Showing</span>
            <span className="inline-flex items-center gap-1.5 bg-green-50 text-green-700 font-semibold px-2.5 py-1.5 rounded-lg">
              {categoryFilter}
              <button
                onClick={() => setCategoryFilter('All')}
                aria-label="Clear category filter"
                className="text-green-600 hover:text-green-900 cursor-pointer leading-none"
              >
                ×
              </button>
            </span>
          </div>
        )}
      </div>

      {/* Product list header */}
      <div className="flex items-baseline justify-between px-1">
        <h2 className="text-sm font-semibold text-slate-900">
          {categoryFilter === 'All' ? 'All Products' : categoryFilter}
        </h2>
        <p className="text-xs text-slate-400">
          {filtered.length} {filtered.length === 1 ? 'product' : 'products'}
        </p>
      </div>

      {/* Product cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((product: any) => {
          const available = product.total_quantity - product.sold_quantity
          const pct = product.total_quantity > 0 ? Math.round((available / product.total_quantity) * 100) : 0
          const isOut = available === 0
          const isLow = available > 0 && available <= 5

          const status = isOut
            ? { label: 'Out of stock', cls: 'bg-red-100 text-red-700' }
            : isLow
            ? { label: 'Low stock', cls: 'bg-orange-100 text-orange-700' }
            : { label: 'In stock', cls: 'bg-emerald-100 text-emerald-700' }

          return (
            <div key={product.id} className={cn('card p-5 card-hover transition-all', isOut && 'border-red-200 bg-red-50/30')}>
              {/* 1 — what is it */}
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 truncate">{product.name}</p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {product.company?.name ?? '—'} · {product.category}
                  </p>
                </div>
                <span className={cn('text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0', status.cls)}>
                  {status.label}
                </span>
              </div>

              {/* 2 — the one number that matters */}
              <p className={cn('mt-3 text-3xl font-bold leading-none', isOut ? 'text-red-600' : 'text-slate-900')}>
                {formatNumber(available)}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                available · {formatNumber(product.sold_quantity)} of {formatNumber(product.total_quantity)} sold
              </p>

              {/* 3 — how full is the shelf */}
              <div className="mt-3.5 flex items-center gap-2">
                <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden flex">
                  <div className="h-full bg-slate-300" style={{ width: `${100 - pct}%` }} />
                  <div
                    className={cn('h-full', isOut ? 'bg-red-400' : isLow ? 'bg-amber-400' : 'bg-emerald-500')}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="text-xs font-semibold text-slate-600 tabular-nums w-9 text-right">{pct}%</span>
              </div>

              {/* 4 — price */}
              <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-900">{formatCurrency(product.selling_price)}</span>
                <span className="text-xs text-slate-400">per unit</span>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
