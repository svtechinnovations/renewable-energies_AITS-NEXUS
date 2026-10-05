'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/lib/AuthContext'
import { formatCurrency, formatNumber } from '@/lib/utils'
import { Package, ShoppingCart, TrendingDown, Warehouse, ArrowUpRight } from 'lucide-react'
import Link from 'next/link'
import RecentSalesTable from '@/components/dashboard/RecentSalesTable'
import SalesChart from '@/components/dashboard/SalesChart'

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
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => <div key={i} className="card p-5 h-28 animate-pulse bg-slate-50" />)}
      </div>
    </div>
  )

  return (
    <div className="space-y-6 fade-in">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">{isOwner ? 'Overview' : 'My Dashboard'}</h1>
        <p className="text-sm text-slate-500 mt-0.5">{isOwner ? 'Full inventory overview — Main Warehouse' : 'Your sales activity'}</p>
      </div>

      <div className={`grid gap-4 ${isOwner ? 'grid-cols-2 lg:grid-cols-4' : 'grid-cols-2'}`}>
        {isOwner && <StatCard title="Total Products" value={formatNumber(stats.products)} icon={<Package className="w-4 h-4" />} color="green" href="/products" />}
        <StatCard title="Total Sales" value={formatNumber(stats.sales)} icon={<ShoppingCart className="w-4 h-4" />} color="blue" href="/sales" />
        {isOwner && <StatCard title="Stock Value" value={formatCurrency(stats.stockValue)} icon={<Warehouse className="w-4 h-4" />} color="purple" href="/warehouse" />}
        <StatCard title="Revenue" value={formatCurrency(stats.revenue)} icon={<ArrowUpRight className="w-4 h-4" />} color="emerald" href="/sales" />
        {isOwner && stats.deadCount > 0 && (
          <StatCard title="Dead Stock Risk" value={`${stats.deadCount} products`} subtitle={formatCurrency(stats.deadValue) + ' locked'} icon={<TrendingDown className="w-4 h-4" />} color="red" href="/dead-stock" />
        )}
      </div>

      <div className={`grid gap-6 ${isOwner ? 'grid-cols-1 lg:grid-cols-5' : 'grid-cols-1'}`}>
        {isOwner && (
          <div className="lg:col-span-3 card p-5">
            <div className="mb-4">
              <h2 className="text-sm font-semibold text-slate-900">Sales — Last 7 Days</h2>
              <p className="text-xs text-slate-400 mt-0.5">Daily transaction count</p>
            </div>
            <SalesChart data={chartData} />
          </div>
        )}
        <div className={`${isOwner ? 'lg:col-span-2' : ''} card p-5`}>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Recent Sales</h2>
              <p className="text-xs text-slate-400 mt-0.5">Latest transactions</p>
            </div>
            <Link href="/sales" className="text-xs text-green-600 hover:text-green-700 font-medium">View all</Link>
          </div>
          <RecentSalesTable sales={recentSales} isOwner={isOwner} />
        </div>
      </div>
    </div>
  )
}

function StatCard({ title, value, subtitle, icon, color, href }: {
  title: string; value: string; subtitle?: string; icon: React.ReactNode
  color: 'green' | 'blue' | 'purple' | 'emerald' | 'red'; href: string
}) {
  const colors = { green: 'bg-green-50 text-green-600', blue: 'bg-blue-50 text-blue-600', purple: 'bg-violet-50 text-violet-600', emerald: 'bg-emerald-50 text-emerald-600', red: 'bg-red-50 text-red-600' }
  return (
    <Link href={href} className="card p-5 card-hover transition-all block group">
      <div className="flex items-start justify-between">
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${colors[color]}`}>{icon}</div>
        <ArrowUpRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-slate-500 transition-colors" />
      </div>
      <div className="mt-3">
        <p className="text-2xl font-semibold text-slate-900">{value}</p>
        {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
        <p className="text-xs text-slate-400 mt-1">{title}</p>
      </div>
    </Link>
  )
}
