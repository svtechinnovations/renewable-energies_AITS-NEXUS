'use client'

// TEMPORARY: renders every chart config used across the dashboard pages,
// at the real column widths, so layout/rendering can be checked. Delete after use.
import { formatCurrencyShort } from '@/lib/utils'
import VisualChart from '@/components/charts/VisualChart'

const DAYS = ['Wed 30', 'Thu 1', 'Fri 2', 'Sat 3', 'Sun 4', 'Mon 5', 'Tue 6']

export default function ChartsAllPage() {
  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="mx-auto space-y-6" style={{ maxWidth: 1180 }}>

        <section className="space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">Dashboard / Overview</h2>
          <div className="grid gap-4 grid-cols-1 lg:grid-cols-3">
            <div className="lg:col-span-2 space-y-4">
              <VisualChart
                type="bar"
                title="Revenue — Last 7 Days"
                description="28 transactions · ₹5,61,000 booked"
                labels={DAYS}
                series={[{ label: 'Revenue', values: [41000, 96000, 52000, 155000, 78000, 121000, 18000], color: '#34d399' }]}
                formatValue={formatCurrencyShort}
                height={220}
              />
              <VisualChart
                type="line"
                title="Daily Transactions"
                description="Number of sales recorded each day"
                labels={DAYS}
                series={[{ label: 'Sales', values: [2, 5, 3, 7, 4, 6, 1], color: '#60a5fa' }]}
                height={150}
                showLegend={false}
              />
            </div>
            <div className="card p-5">
              <h2 className="text-sm font-semibold text-slate-900">Recent Sales</h2>
              <p className="mt-2 text-xs text-slate-400">(card content omitted)</p>
            </div>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">Services — Workload Split</h2>
          <div className="grid gap-4 grid-cols-1 xl:grid-cols-3">
            <div className="xl:col-span-2 grid grid-cols-3 gap-4">
              {['Total', 'Pending', 'Completed'].map(t => <div key={t} className="card p-4 h-24" />)}
            </div>
            <VisualChart
              type="doughnut"
              title="Workload Split"
              description="Jobs awaiting action vs completed"
              labels={['Pending', 'Completed']}
              series={[{ label: 'Jobs', values: [3, 5], color: '#f59e0b' }]}
              height={150}
              showValuesList
            />
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">Sales</h2>
          <div className="grid gap-4 grid-cols-1 xl:grid-cols-3">
            <VisualChart
              type="doughnut"
              title="Payment Mode Split"
              description="How customers paid"
              labels={['Online', 'Cash']}
              series={[{ label: 'Collected', values: [614700, 36200], color: '#34d399' }]}
              formatValue={formatCurrencyShort}
              height={150}
              showValuesList
            />
            <div className="xl:col-span-2">
              <VisualChart
                type="bar"
                title="Revenue by Product"
                description="Top earners across all recorded sales"
                labels={['Solar Panel', 'Industrial Water', 'Commercial RO', 'Off-Grid Solar', 'Automatic Pump']}
                series={[{ label: 'Revenue', values: [216000, 90000, 37500, 34000, 3200], color: '#60a5fa' }]}
                formatValue={formatCurrencyShort}
                height={150}
                showLegend={false}
              />
            </div>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">Products</h2>
          <div className="grid gap-4 grid-cols-1 xl:grid-cols-3">
            <VisualChart
              type="doughnut"
              title="Stock Value by Category"
              description="Capital held per product category"
              labels={['Solar System', 'Water Softener', 'RO System', 'Control Panel']}
              series={[{ label: 'Value', values: [2100000, 840000, 420000, 116000], color: '#34d399' }]}
              formatValue={formatCurrencyShort}
              height={150}
              showValuesList
            />
            <div className="xl:col-span-2">
              <VisualChart
                type="bar"
                title="Units Received vs Sold"
                description="How much of each category has moved"
                labels={['Solar System', 'Water Softener', 'RO System', 'Control Panel']}
                series={[
                  { label: 'Received', values: [120, 40, 25, 60], color: '#60a5fa' },
                  { label: 'Sold', values: [78, 22, 13, 35], color: '#34d399' },
                ]}
                height={150}
              />
            </div>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">Warehouse</h2>
          <div className="grid gap-4 grid-cols-1 xl:grid-cols-3">
            <VisualChart
              type="doughnut"
              title="Available Stock by Category"
              description="Units ready to sell, per category"
              labels={['Solar System', 'Water Softener', 'RO System', 'Control Panel']}
              series={[{ label: 'Available', values: [42, 18, 12, 25], color: '#34d399' }]}
              height={150}
              showValuesList
            />
            <div className="xl:col-span-2">
              <VisualChart
                type="bar"
                title="Received vs Sold"
                description="Throughput by category"
                labels={['Solar System', 'Water Softener', 'RO System', 'Control Panel']}
                series={[
                  { label: 'Received', values: [120, 40, 25, 60], color: '#60a5fa' },
                  { label: 'Sold', values: [78, 22, 13, 35], color: '#34d399' },
                ]}
                height={150}
              />
            </div>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">Dead Stock — Risk Distribution (in-card)</h2>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="card p-5">
              <h2 className="text-sm font-semibold text-slate-900 mb-1">Risk Distribution</h2>
              <p className="text-xs text-slate-400 mb-4">All 29 products</p>
              <VisualChart
                type="doughnut"
                labels={['Healthy', 'Slow Moving', 'At Risk', 'Dead Stock']}
                series={[{ label: 'Products', values: [18, 6, 3, 2], color: '#34d399' }]}
                height={190}
                showValuesList
              />
            </div>
            <div className="lg:col-span-2 card p-5">
              <h2 className="text-sm font-semibold text-slate-900 mb-1">Highest Risk Products</h2>
              <p className="text-xs text-slate-400">(card content omitted)</p>
            </div>
          </div>
        </section>

      </div>
    </div>
  )
}
