import { formatCurrency, formatDate } from '@/lib/utils'
import type { Sale } from '@/lib/types'

export default function RecentSalesTable({ sales, isOwner, limit, showDate = true }: {
  sales: Sale[]
  isOwner: boolean
  /** Cap the number of rows shown (card grid alignment) */
  limit?: number
  /** Hide the date line when the column is narrow */
  showDate?: boolean
}) {
  const rows = limit ? sales.slice(0, limit) : sales

  if (!rows.length) {
    return (
      <div className="text-center py-8 text-sm text-slate-400">
        No sales recorded yet
      </div>
    )
  }

  return (
    <div className="space-y-0.5">
      {rows.map(sale => (
        <div
          key={sale.id}
          className="flex items-center justify-between gap-3 py-2 border-b border-slate-50 last:border-0"
        >
          <div className="min-w-0">
            <p className="text-[13px] font-medium text-slate-900 truncate">{sale.customer_name}</p>
            <p className="text-[11px] text-slate-400 truncate">
              {(sale.product as { name: string })?.name ?? '—'} · {sale.quantity_sold} unit{sale.quantity_sold > 1 ? 's' : ''}
            </p>
          </div>
          <div className="text-right shrink-0">
            <p className="text-[13px] font-medium text-slate-900 tabular-nums">
              {formatCurrency(sale.total_amount ?? 0)}
            </p>
            {showDate && (
              <p className="text-[11px] text-slate-400 tabular-nums">{formatDate(sale.sale_date)}</p>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}
