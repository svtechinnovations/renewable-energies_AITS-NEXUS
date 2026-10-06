'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/lib/AuthContext'
import { formatCurrency, formatCurrencyShort, formatNumber } from '@/lib/utils'
import {
  Package, ShoppingCart, TrendingDown, Warehouse, ArrowUpRight, Plus,
  Receipt, Layers, ArrowDownLeft,
} from 'lucide-react'
import Link from 'next/link'
import RecentSalesTable from '@/components/dashboard/RecentSalesTable'
import VisualChart from '@/components/charts/VisualChart'

import { useRouter } from 'next/navigation'

export default function DashboardPage() {
  const router = useRouter()
  const { profile, supabase } = useAuth()
  const isOwner = profile?.role === 'owner'

  useEffect(() => {
    if (profile?.role === 'technician') {
      router.replace('/technician')
    }
  }, [profile, router])

  const [stats, setStats] = useState({ products: 0, sales: 0, revenue: 0, stockValue: 0, deadCount: 0, deadValue: 0 })
  const [recentSales, setRecentSales] = useState<any[]>([])
  const [chartData, setChartData] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const last7Days = Array.from({ length: 7 }, (_, i) => {
        const d = new Date(); d.setDate(d.getDate() - (6 - i))
        return d.toISOString().split('T')[0]
      })

      // Products
      const { data: products } = await supabase
        .from('products').select('total_quantity, sold_quantity, selling_price').eq('is_archived', false)

      // Sales
      let salesQuery = supabase
        .from('sales')
        .select('*, product:products(name, selling_price), seller:profiles(name)')
        .order('created_at', { ascending: false })
      if (!isOwner) salesQuery = salesQuery.eq('sold_by', profile!.id)
      const { data: sales } = await salesQuery

      // Dead stock (owner only)
      let deadCount = 0, deadValue = 0
      if (isOwner) {
        const { data: dead } = await supabase
          .from('dead_stock_analysis').select('capital_locked, risk_level').neq('risk_level', 'Healthy')
        deadCount = dead?.length ?? 0
        deadValue = dead?.reduce((s, p) => s + (p.capital_locked ?? 0), 0) ?? 0
      }

      const totalProducts = products?.length ?? 0
      const stockValue = products?.reduce((s, p) => s + ((p.total_quantity - p.sold_quantity) * p.selling_price), 0) ?? 0
      const revenue = sales?.reduce((s, p) => s + (p.total_amount ?? 0), 0) ?? 0

      setStats({ products: totalProducts, sales: sales?.length ?? 0, revenue, stockValue, deadCount, deadValue })
      setRecentSales(sales?.slice(0, 8) ?? [])
      setChartData(last7Days.map(date => ({
        date: new Date(date).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' }),
        sales: sales?.filter(s => s.sale_date === date).length ?? 0,
        revenue: sales?.filter(s => s.sale_date === date).reduce((s, x) => s + (x.total_amount ?? 0), 0) ?? 0,
      })))
      setLoading(false)
    }
    load()
  }, [])

  if (loading) return (
    <div className="space-y-6 fade-in">
      <div className="h-8 w-48 bg-slate-100 rounded-lg animate-pulse" />
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {[...Array(5)].map((_, i) => <div key={i} className="card h-24 animate-pulse bg-slate-50" />)}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 card h-64 animate-pulse bg-slate-50" />
        <div className="card h-64 animate-pulse bg-slate-50" />
      </div>
    </div>
  )

  /* Derived insights — computed from data already fetched, no extra queries. */
  const weekSales = chartData.reduce((s, d) => s + (d.sales ?? 0), 0)
  const weekRevenue = chartData.reduce((s, d) => s + (d.revenue ?? 0), 0)
  const cashRevenue = recentSales.reduce((s, x) => s + (x.payment_mode === 'Cash' ? (x.total_amount ?? 0) : 0), 0)
  const onlineRevenue = recentSales.reduce((s, x) => s + (x.payment_mode === 'Online' ? (x.total_amount ?? 0) : 0), 0)
  const isDeadStockAlert = isOwner && stats.deadCount > 0

  return (
    <div className="space-y-4 fade-in">
      {/* 1. HEADER — title on the left, actions filling the right */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">
            {isOwner ? 'Overview' : 'My Dashboard'}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {isOwner ? 'Main Warehouse · last 7 days' : 'Your sales activity · last 7 days'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/sales"
            className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Record Sale
          </Link>
          {isOwner && (
            <Link
              href="/products"
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <Package className="w-3.5 h-3.5" />
              Inventory
            </Link>
          )}
        </div>
      </div>

      {/* 2. KPI STRIP — one row, no orphaned card */}
      <div className={`grid gap-3 grid-cols-2 ${isOwner ? 'lg:grid-cols-5' : 'lg:grid-cols-4'}`}>
        {isOwner && (
          <StatCard
            title="Total Products"
            value={formatNumber(stats.products)}
            subtitle="Active SKUs"
            icon={<Package className="w-3.5 h-3.5" />}
            tone="slate"
            href="/products"
          />
        )}
        <StatCard
          title="Total Sales"
          value={formatNumber(stats.sales)}
          subtitle="All time"
          icon={<ShoppingCart className="w-3.5 h-3.5" />}
          tone="blue"
          href="/sales"
        />
        <StatCard
          title="Revenue"
          value={formatCurrency(stats.revenue)}
          subtitle="Collected"
          icon={<ArrowUpRight className="w-3.5 h-3.5" />}
          tone="emerald"
          href="/sales"
        />
        {isOwner && (
          <StatCard
            title="Stock Value"
            value={formatCurrency(stats.stockValue)}
            subtitle="On hand"
            icon={<Warehouse className="w-3.5 h-3.5" />}
            tone="violet"
            href="/warehouse"
          />
        )}
        {isDeadStockAlert && (
          <StatCard
            title="Dead Stock Risk"
            value={`${stats.deadCount}`}
            subtitle={`${formatCurrency(stats.deadValue)} locked`}
            icon={<TrendingDown className="w-3.5 h-3.5" />}
            tone="red"
            href="/dead-stock"
          />
        )}
      </div>

      {/* 3. CHART (2/3) + SIDE COLUMN (1/3) */}
      <div className="grid gap-4 grid-cols-1 lg:grid-cols-3">
        {isOwner && (
          <div className="lg:col-span-2 space-y-4">
            <VisualChart
              type="bar"
              title="Revenue — Last 7 Days"
              description={`${weekSales} transaction${weekSales === 1 ? '' : 's'} · ${formatCurrency(weekRevenue)} booked`}
              labels={chartData.map(d => d.date)}
              series={[{ label: 'Revenue', values: chartData.map(d => d.revenue ?? 0), color: '#34d399' }]}
              formatValue={formatCurrencyShort}
              height={220}
            />
            <VisualChart
              type="line"
              title="Daily Transactions"
              description="Number of sales recorded each day"
              labels={chartData.map(d => d.date)}
              series={[{ label: 'Sales', values: chartData.map(d => d.sales ?? 0), color: '#60a5fa' }]}
              height={150}
              showLegend={false}
            />
          </div>
        )}

        <div className={`${isOwner ? 'lg:col-span-1' : 'lg:col-span-3'} card p-5 flex flex-col`}>
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Recent Sales</h2>
              <p className="text-xs text-slate-400 mt-0.5">Latest transactions</p>
            </div>
            <Link href="/sales" className="text-xs text-green-600 hover:text-green-700 font-medium shrink-0">
              View all
            </Link>
          </div>
          <RecentSalesTable sales={recentSales} isOwner={isOwner} limit={6} showDate={!isOwner} />
        </div>
      </div>

      {/* 4. INSIGHT ROW — fills the lower viewport with derived figures */}
      <div className={`grid gap-4 grid-cols-1 sm:grid-cols-3 ${isOwner ? '' : 'hidden'}`}>
        <MiniStat
          label="This Week"
          value={`${weekSales} sales`}
          hint={`${formatCurrency(weekRevenue)} booked`}
          icon={<Layers className="w-3.5 h-3.5" />}
          tone="slate"
        />
        <MiniStat
          label="Cash Collected"
          value={formatCurrency(cashRevenue)}
          hint="On-site payments"
          icon={<Receipt className="w-3.5 h-3.5" />}
          tone="amber"
        />
        <MiniStat
          label="Online Received"
          value={formatCurrency(onlineRevenue)}
          hint="Bank / UPI transfers"
          icon={<ArrowDownLeft className="w-3.5 h-3.5" />}
          tone="blue"
        />
      </div>
    </div>
  )
}

type Tone = 'slate' | 'blue' | 'violet' | 'emerald' | 'red' | 'amber'

const TONES: Record<Tone, string> = {
  slate: 'bg-slate-100 text-slate-600',
  blue: 'bg-blue-50 text-blue-600',
  violet: 'bg-violet-50 text-violet-600',
  emerald: 'bg-emerald-50 text-emerald-600',
  red: 'bg-red-50 text-red-600',
  amber: 'bg-amber-50 text-amber-600',
}

function StatCard({ title, value, subtitle, icon, tone, href }: {
  title: string; value: string; subtitle?: string; icon: React.ReactNode
  tone: Tone; href: string
}) {
  return (
    <Link href={href} className="card px-3 sm:px-4 py-3 sm:py-3.5 card-hover transition-all block group">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] text-slate-500 leading-none truncate">{title}</span>
        <span className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 ${TONES[tone]}`}>
          {icon}
        </span>
      </div>
      <p className="text-base sm:text-lg font-semibold text-slate-900 mt-2 font-mono leading-none tabular-nums truncate">
        {value}
      </p>
      <div className="flex items-center justify-between gap-2 mt-1.5">
        {subtitle && <span className="text-[10px] sm:text-[10.5px] text-slate-400 truncate">{subtitle}</span>}
        <ArrowUpRight className="w-3 h-3 text-slate-300 group-hover:text-slate-500 transition-colors shrink-0" />
      </div>
    </Link>
  )
}

function MiniStat({ label, value, hint, icon, tone }: {
  label: string; value: string; hint: string; icon: React.ReactNode; tone: Tone
}) {
  return (
    <div className="card px-4 py-3.5 flex items-center gap-3">
      <span className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${TONES[tone]}`}>
        {icon}
      </span>
      <div className="min-w-0">
        <p className="text-[11px] text-slate-500 leading-none">{label}</p>
        <p className="text-sm font-semibold text-slate-900 mt-1 tabular-nums truncate">{value}</p>
        <p className="text-[10.5px] text-slate-400 mt-0.5 truncate">{hint}</p>
      </div>
    </div>
  )
}
