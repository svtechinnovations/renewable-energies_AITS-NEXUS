'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/lib/AuthContext'
import { formatCurrency, formatNumber, getRiskColor, getRiskDot, cn } from '@/lib/utils'
import { AlertTriangle, Search } from 'lucide-react'
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts'

const RISK_COLORS: Record<string, string> = { 'Healthy': '#16a34a', 'Slow Moving': '#ca8a04', 'At Risk': '#ea580c', 'Dead Stock': '#dc2626' }
const RECOMMENDATIONS: Record<string, string> = {
  'Healthy': 'Keep monitoring stock levels.',
  'Slow Moving': 'Consider a promotion or bundle deal.',
  'At Risk': 'Offer a discount to clear stock soon.',
  'Dead Stock': 'Urgent: Liquidate, return to supplier, or run a clearance sale.',
}

export default function DeadStockPage() {
  const { supabase } = useAuth()
  const [products, setProducts] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('All')

  useEffect(() => {
    supabase.from('dead_stock_analysis').select('*').order('risk_score', { ascending: false })
      .then(({ data }) => { setProducts(data ?? []); setLoading(false) })
  }, [])

  const filtered = products.filter(p => {
    const matchSearch = p.name?.toLowerCase().includes(search.toLowerCase()) || (p.company_name ?? '').toLowerCase().includes(search.toLowerCase())
    return matchSearch && (filter === 'All' || p.risk_level === filter)
  })

  const deadCount = products.filter(p => p.risk_level === 'Dead Stock').length
  const atRiskCount = products.filter(p => p.risk_level === 'At Risk').length
  const slowCount = products.filter(p => p.risk_level === 'Slow Moving').length
  const healthyCount = products.filter(p => p.risk_level === 'Healthy').length
  const totalCapitalLocked = products.filter(p => p.risk_level !== 'Healthy').reduce((sum, p) => sum + (p.capital_locked ?? 0), 0)

  const pieData = [
    { name: 'Healthy', value: healthyCount, color: RISK_COLORS['Healthy'] },
    { name: 'Slow Moving', value: slowCount, color: RISK_COLORS['Slow Moving'] },
    { name: 'At Risk', value: atRiskCount, color: RISK_COLORS['At Risk'] },
    { name: 'Dead Stock', value: deadCount, color: RISK_COLORS['Dead Stock'] },
  ].filter(d => d.value > 0)

  if (loading) return (
    <div className="space-y-5 fade-in">
      <div className="h-8 w-48 bg-slate-100 rounded-lg animate-pulse" />
      <div className="grid grid-cols-4 gap-4">{[...Array(4)].map((_, i) => <div key={i} className="card h-24 animate-pulse bg-slate-50" />)}</div>
    </div>
  )

  return (
    <div className="space-y-6 fade-in">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Dead Stock Analysis</h1>
        <p className="text-sm text-slate-500 mt-0.5">AI-powered inventory risk detection</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Dead Stock', value: deadCount, color: 'red', sub: 'products' },
          { label: 'At Risk', value: atRiskCount, color: 'orange', sub: 'products' },
          { label: 'Slow Moving', value: slowCount, color: 'yellow', sub: 'products' },
          { label: 'Capital Locked', value: formatCurrency(totalCapitalLocked), color: 'purple', sub: 'in risky stock' },
        ].map(({ label, value, color, sub }) => (
          <div key={label} className="card p-5">
            <div className={cn('text-xs font-medium px-2 py-1 rounded-md inline-block mb-3', {
              red: 'bg-red-50 text-red-600', orange: 'bg-orange-50 text-orange-600',
              yellow: 'bg-yellow-50 text-yellow-600', purple: 'bg-violet-50 text-violet-600',
            }[color])}>
              {label}
            </div>
            <p className="text-2xl font-semibold text-slate-900">{value}</p>
            <p className="text-xs text-slate-400 mt-0.5">{sub}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-1">Risk Distribution</h2>
          <p className="text-xs text-slate-400 mb-4">All {products.length} products</p>
          {pieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" innerRadius={55} outerRadius={80} paddingAngle={3} dataKey="value">
                  {pieData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                </Pie>
                <Tooltip contentStyle={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: 8, fontSize: 12 }} />
                <Legend iconType="circle" iconSize={8} formatter={(v) => <span className="text-xs text-slate-600">{v}</span>} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-40 text-slate-300 text-sm">No products yet</div>
          )}
        </div>

        <div className="lg:col-span-2 card p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-1">Highest Risk Products</h2>
          <p className="text-xs text-slate-400 mb-4">Requires immediate action</p>
          <div className="space-y-3">
            {products.filter(p => p.risk_level === 'Dead Stock' || p.risk_level === 'At Risk').slice(0, 5).map((p: any) => (
              <div key={p.id} className="flex items-center gap-3">
                <div className={cn('w-2 h-2 rounded-full shrink-0', getRiskDot(p.risk_level))} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-900 truncate">{p.name}</p>
                  <p className="text-xs text-slate-400">{p.days_since_last_sale === 999 ? 'Never sold' : `${p.days_since_last_sale}d since last sale`}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm font-medium text-slate-900">{formatCurrency(p.capital_locked)}</p>
                  <p className="text-xs text-slate-400">{p.available_quantity} units</p>
                </div>
              </div>
            ))}
            {products.filter(p => p.risk_level === 'Dead Stock' || p.risk_level === 'At Risk').length === 0 && (
              <div className="text-center py-6 text-sm text-slate-400">🎉 No high-risk products right now!</div>
            )}
          </div>
        </div>
      </div>

      <div className="card p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search products..."
            className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-lg bg-slate-50 focus:bg-white focus:border-green-400 outline-none" />
        </div>
        <div className="flex gap-2 flex-wrap">
          {['All', 'Dead Stock', 'At Risk', 'Slow Moving', 'Healthy'].map(opt => (
            <button key={opt} onClick={() => setFilter(opt)}
              className={cn('px-3 py-1.5 text-xs font-medium rounded-lg transition-colors', filter === opt ? 'bg-green-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200')}>
              {opt}
            </button>
          ))}
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-100">
                <th className="text-left text-xs font-medium text-slate-400 px-5 py-3.5 uppercase tracking-wide">Product</th>
                <th className="text-left text-xs font-medium text-slate-400 px-4 py-3.5 uppercase tracking-wide">Risk</th>
                <th className="text-right text-xs font-medium text-slate-400 px-4 py-3.5 uppercase tracking-wide">Available</th>
                <th className="text-right text-xs font-medium text-slate-400 px-4 py-3.5 uppercase tracking-wide">Last Sale</th>
                <th className="text-right text-xs font-medium text-slate-400 px-4 py-3.5 uppercase tracking-wide">Capital Locked</th>
                <th className="text-left text-xs font-medium text-slate-400 px-4 py-3.5 uppercase tracking-wide">Recommendation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filtered.length === 0 ? (
                <tr><td colSpan={6} className="text-center py-12 text-sm text-slate-400">
                  <AlertTriangle className="w-8 h-8 mx-auto mb-2 text-slate-200" />No products found
                </td></tr>
              ) : filtered.map((p: any) => (
                <tr key={p.id} className="table-row-hover">
                  <td className="px-5 py-3.5">
                    <p className="text-sm font-medium text-slate-900">{p.name}</p>
                    <p className="text-xs text-slate-400">{p.company_name ?? '—'} · {p.category}</p>
                  </td>
                  <td className="px-4 py-3.5">
                    <span className={cn('text-xs font-medium px-2.5 py-1 rounded-full', getRiskColor(p.risk_level))}>{p.risk_level}</span>
                  </td>
                  <td className="px-4 py-3.5 text-right text-sm text-slate-700">{formatNumber(p.available_quantity)}</td>
                  <td className="px-4 py-3.5 text-right text-sm text-slate-500">
                    {p.days_since_last_sale === 999 ? <span className="text-red-500">Never sold</span> : `${p.days_since_last_sale}d ago`}
                  </td>
                  <td className="px-4 py-3.5 text-right text-sm font-medium text-slate-900">{formatCurrency(p.capital_locked)}</td>
                  <td className="px-4 py-3.5"><p className="text-xs text-slate-500 max-w-xs">{RECOMMENDATIONS[p.risk_level]}</p></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
