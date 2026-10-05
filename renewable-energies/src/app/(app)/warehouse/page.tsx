'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/lib/AuthContext'
import { formatCurrency, formatNumber, cn } from '@/lib/utils'
import { Warehouse, Package, TrendingUp, IndianRupee, Search } from 'lucide-react'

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
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { icon: <Package className="w-4 h-4 text-green-600" />, bg: 'bg-green-50', value: formatNumber(products.length), label: 'Total Products' },
          { icon: <IndianRupee className="w-4 h-4 text-blue-600" />, bg: 'bg-blue-50', value: formatCurrency(totalStockValue), label: 'Stock Value' },
          { icon: <TrendingUp className="w-4 h-4 text-emerald-600" />, bg: 'bg-emerald-50', value: formatCurrency(salesRevenue), label: 'Revenue This Month' },
          { icon: <Warehouse className="w-4 h-4 text-red-500" />, bg: 'bg-red-50', value: outOfStock, label: 'Out of Stock', extra: lowStock > 0 ? `+${lowStock} low` : null },
        ].map(({ icon, bg, value, label, extra }) => (
          <div key={label} className="card p-5">
            <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center mb-3', bg)}>{icon}</div>
            <div className="flex items-baseline gap-2">
              <p className="text-2xl font-semibold text-slate-900">{value}</p>
              {extra && <p className="text-sm text-orange-500">{extra}</p>}
            </div>
            <p className="text-xs text-slate-400 mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      {/* Category bars */}
      <div className="card p-5">
        <h2 className="text-sm font-semibold text-slate-900 mb-4">Stock by Category</h2>
        <div className="space-y-3">
          {Array.from(new Set(products.map((p: any) => p.category))).map(cat => {
            const catProducts = products.filter((p: any) => p.category === cat)
            const catAvail = catProducts.reduce((s, p) => s + (p.total_quantity - p.sold_quantity), 0)
            const catTotal = catProducts.reduce((s, p) => s + p.total_quantity, 0)
            const pct = catTotal > 0 ? Math.round((catAvail / catTotal) * 100) : 0
            return (
              <div key={String(cat)}>
                <div className="flex items-center justify-between text-sm mb-1.5">
                  <span className="text-slate-700 font-medium">{String(cat)}</span>
                  <span className="text-slate-500 text-xs">{formatNumber(catAvail)} / {formatNumber(catTotal)} units</span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div className={cn('h-full rounded-full transition-all', pct > 50 ? 'bg-green-500' : pct > 20 ? 'bg-yellow-500' : 'bg-red-500')} style={{ width: `${pct}%` }} />
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Filters */}
      <div className="card p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search products..."
            className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-lg bg-slate-50 focus:bg-white focus:border-green-400 outline-none" />
        </div>
        <div className="flex gap-2 flex-wrap">
          {categories.map(cat => (
            <button key={String(cat)} onClick={() => setCategoryFilter(String(cat))}
              className={cn('px-3 py-1.5 text-xs font-medium rounded-lg transition-colors', categoryFilter === cat ? 'bg-green-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200')}>
              {String(cat)}
            </button>
          ))}
        </div>
      </div>

      {/* Product cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((product: any) => {
          const available = product.total_quantity - product.sold_quantity
          const pct = product.total_quantity > 0 ? (available / product.total_quantity) * 100 : 0
          const isOut = available === 0
          const isLow = available > 0 && available <= 5
          return (
            <div key={product.id} className={cn('card p-5 card-hover transition-all', isOut && 'border-red-200 bg-red-50/30')}>
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-slate-900 truncate">{product.name}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{product.company?.name ?? '—'}</p>
                </div>
                <span className={cn('text-xs font-medium px-2 py-0.5 rounded-full ml-2 shrink-0',
                  isOut ? 'bg-red-100 text-red-600' : isLow ? 'bg-orange-100 text-orange-600' : 'bg-slate-100 text-slate-500')}>
                  {isOut ? 'Out' : isLow ? 'Low' : product.category}
                </span>
              </div>
              <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden mb-3">
                <div className={cn('h-full rounded-full transition-all', pct > 50 ? 'bg-green-500' : pct > 20 ? 'bg-yellow-500' : 'bg-red-500')} style={{ width: `${pct}%` }} />
              </div>
              <div className="flex items-end justify-between">
                <div>
                  <p className="text-2xl font-bold text-slate-900">{formatNumber(available)}</p>
                  <p className="text-xs text-slate-400">of {formatNumber(product.total_quantity)} available</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold text-slate-900">{formatCurrency(product.selling_price)}</p>
                  <p className="text-xs text-slate-400">per unit</p>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
