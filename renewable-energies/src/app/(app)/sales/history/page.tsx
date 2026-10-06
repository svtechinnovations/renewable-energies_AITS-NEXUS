'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/lib/AuthContext'
import { formatCurrency, formatDate, cn } from '@/lib/utils'
import { ShoppingCart } from 'lucide-react'

export default function MySalesPage() {
  const { profile, supabase } = useAuth()
  const [sales, setSales] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase
      .from('sales')
      .select('*, product:products(name, selling_price)')
      .eq('sold_by', profile!.id)
      .order('created_at', { ascending: false })
      .then(({ data }) => { setSales(data ?? []); setLoading(false) })
  }, [])

  const totalRevenue = sales.reduce((s, x) => s + (x.total_amount ?? 0), 0)
  const totalQty = sales.reduce((s, x) => s + x.quantity_sold, 0)

  if (loading) return (
    <div className="space-y-5 fade-in">
      <div className="h-8 w-48 bg-slate-100 rounded-lg animate-pulse" />
      <div className="card h-64 animate-pulse bg-slate-50" />
    </div>
  )

  return (
    <div className="space-y-5 fade-in">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">My Sales History</h1>
        <p className="text-sm text-slate-500 mt-0.5">{sales.length} sales · {formatCurrency(totalRevenue)} total · {totalQty} units sold</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[
          { label: 'Total Sales', value: sales.length },
          { label: 'Units Sold', value: totalQty },
          { label: 'Revenue', value: formatCurrency(totalRevenue) },
        ].map(({ label, value }) => (
          <div key={label} className="card p-3.5 sm:p-4 text-center">
            <p className="text-xl sm:text-2xl font-semibold text-slate-900 font-mono">{value}</p>
            <p className="text-xs text-slate-400 mt-1">{label}</p>
          </div>
        ))}
      </div>

      {/* Mobile Card List (< md) */}
      <div className="space-y-3 md:hidden">
        {sales.length === 0 ? (
          <div className="card p-10 text-center text-sm text-slate-400">
            <ShoppingCart className="w-8 h-8 mx-auto mb-2 text-slate-200" />
            You haven&apos;t recorded any sales yet.
          </div>
        ) : (
          sales.map(sale => (
            <div key={sale.id} className="card p-4 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-slate-900">{sale.customer_name}</p>
                  <a
                    href={`tel:${sale.customer_phone}`}
                    className="text-xs text-slate-500 hover:text-emerald-600 tabular-nums"
                  >
                    📞 {sale.customer_phone}
                  </a>
                </div>
                <span
                  className={cn(
                    'text-[11px] px-2 py-0.5 rounded-md font-semibold shrink-0',
                    sale.payment_mode === 'Cash'
                      ? 'bg-amber-50 text-amber-700 border border-amber-200/60'
                      : 'bg-blue-50 text-blue-700 border border-blue-200/60'
                  )}
                >
                  {sale.payment_mode}
                </span>
              </div>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-slate-600 font-medium truncate max-w-[180px]">
                  {sale.product?.name ?? '—'}
                </span>
                <span className="text-slate-400">
                  Qty: <strong className="text-slate-700">{sale.quantity_sold}</strong>
                </span>
              </div>

              <div className="pt-1.5 border-t border-slate-100 flex items-center justify-between">
                <span className="text-sm font-bold font-mono text-slate-900">
                  {formatCurrency(sale.total_amount ?? 0)}
                </span>
                <span className="text-[11px] text-slate-400 tabular-nums">
                  {formatDate(sale.sale_date)}
                </span>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Desktop Table (>= md) */}
      <div className="hidden md:block card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-100">
                <th className="text-left text-xs font-medium text-slate-400 px-5 py-3.5 uppercase tracking-wide">Customer</th>
                <th className="text-left text-xs font-medium text-slate-400 px-4 py-3.5 uppercase tracking-wide">Product</th>
                <th className="text-right text-xs font-medium text-slate-400 px-4 py-3.5 uppercase tracking-wide">Qty</th>
                <th className="text-right text-xs font-medium text-slate-400 px-4 py-3.5 uppercase tracking-wide">Amount</th>
                <th className="text-left text-xs font-medium text-slate-400 px-4 py-3.5 uppercase tracking-wide">Payment</th>
                <th className="text-left text-xs font-medium text-slate-400 px-4 py-3.5 uppercase tracking-wide">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {sales.length === 0 ? (
                <tr><td colSpan={6} className="text-center py-12 text-sm text-slate-400">
                  <ShoppingCart className="w-8 h-8 mx-auto mb-2 text-slate-200" />
                  You haven&apos;t recorded any sales yet.
                </td></tr>
              ) : sales.map(sale => (
                <tr key={sale.id} className="table-row-hover">
                  <td className="px-5 py-3.5">
                    <p className="text-sm font-medium text-slate-900">{sale.customer_name}</p>
                    <p className="text-xs text-slate-400">{sale.customer_phone}</p>
                  </td>
                  <td className="px-4 py-3.5 text-sm text-slate-700">{sale.product?.name ?? '—'}</td>
                  <td className="px-4 py-3.5 text-right text-sm text-slate-700">{sale.quantity_sold}</td>
                  <td className="px-4 py-3.5 text-right text-sm font-medium text-slate-900">{formatCurrency(sale.total_amount ?? 0)}</td>
                  <td className="px-4 py-3.5">
                    <span className={cn('text-xs px-2 py-1 rounded-md font-medium',
                      sale.payment_mode === 'Cash' ? 'bg-amber-50 text-amber-700' : 'bg-blue-50 text-blue-700')}>
                      {sale.payment_mode}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-sm text-slate-500">{formatDate(sale.sale_date)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
