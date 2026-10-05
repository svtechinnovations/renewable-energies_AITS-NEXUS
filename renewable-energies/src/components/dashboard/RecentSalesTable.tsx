import { formatCurrency, formatDate } from '@/lib/utils'
import type { Sale } from '@/lib/types'

export default function RecentSalesTable({ sales, isOwner }: { sales: Sale[], isOwner: boolean }) {
  if (!sales.length) {
    return (
      <div className="text-center py-8 text-sm text-slate-400">
        No sales recorded yet
      </div>
    )
  }

  return (
    <div className="space-y-2">
      {sales.map(sale => (
        <div key={sale.id} className="flex items-center justify-between py-2.5 border-b border-slate-50 last:border-0">
          <div className="min-w-0">
            <p className="text-sm font-medium text-slate-900 truncate">{sale.customer_name}</p>
            <p className="text-xs text-slate-400 truncate">
              {(sale.product as { name: string })?.name ?? '—'} · {sale.quantity_sold} unit{sale.quantity_sold > 1 ? 's' : ''}
            </p>
          </div>
          <div className="text-right shrink-0 ml-3">
            <p className="text-sm font-medium text-slate-900">{formatCurrency(sale.total_amount ?? 0)}</p>
            <p className="text-xs text-slate-400">{formatDate(sale.sale_date)}</p>
          </div>
        </div>
      ))}
    </div>
  )
}
