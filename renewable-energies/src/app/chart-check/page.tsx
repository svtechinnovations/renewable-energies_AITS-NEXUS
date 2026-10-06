'use client'

// TEMPORARY chart verification preview — delete after use.
import { formatCurrencyShort } from '@/lib/utils'
import VisualChart from '@/components/charts/VisualChart'

const DAYS = ['Wed 30', 'Thu 1', 'Fri 2', 'Sat 3', 'Sun 4', 'Mon 5', 'Tue 6']
const REVENUE = [41000, 96000, 52000, 155000, 78000, 121000, 18000]
const COUNTS = [2, 5, 3, 7, 4, 6, 1]

const MODES = ['Cash', 'Online']
const MODE_VALUES = [36200, 614700]

const RISK = ['Healthy', 'Slow Moving', 'At Risk', 'Dead Stock']
const RISK_VALUES = [18, 6, 3, 2]

export default function ChartCheckPage() {
  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="mx-auto space-y-5" style={{ maxWidth: 1180 }}>
        <div className="grid gap-4 grid-cols-1 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-4">
            <VisualChart
              type="bar"
              title="Revenue — Last 7 Days"
              description="28 transactions · ₹5,61,000 booked"
              labels={DAYS}
              series={[{ label: 'Revenue', values: REVENUE, color: '#34d399' }]}
              formatValue={formatCurrencyShort}
              goal={{ value: 100000, label: 'Daily target' }}
              height={220}
            />
            <VisualChart
              type="line"
              title="Revenue vs Transactions"
              description="Two datasets on one axis"
              labels={DAYS}
              series={[
                { label: 'Revenue', values: REVENUE, color: '#34d399' },
                { label: 'Txns ×10k', values: COUNTS.map(c => c * 10000), color: '#60a5fa' },
              ]}
              formatValue={formatCurrencyShort}
              height={180}
            />
          </div>

          <div className="space-y-4">
            <VisualChart
              type="doughnut"
              title="Payment Mode Split"
              description="Cash vs Online collected"
              labels={MODES}
              series={[{ label: 'Collected', values: MODE_VALUES, color: '#34d399' }]}
              formatValue={formatCurrencyShort}
              height={170}
              showValuesList
            />
            <VisualChart
              type="pie"
              title="Inventory Risk Mix"
              description="Products by dead-stock risk level"
              labels={RISK}
              series={[{ label: 'Products', values: RISK_VALUES, color: '#60a5fa' }]}
              height={170}
              showValuesList
            />
          </div>
        </div>

        <div className="grid gap-4 grid-cols-1 sm:grid-cols-3">
          <VisualChart
            type="radar"
            title="Category Coverage"
            labels={['Solar', 'Softeners', 'RO', 'Panels', 'Descalers']}
            series={[{ label: 'Units', values: [42, 18, 12, 25, 9], color: '#34d399' }]}
            height={200}
            showLegend={false}
          />
          <VisualChart
            type="polarArea"
            title="Sales by Category"
            labels={['Solar', 'Softeners', 'RO', 'Panels', 'Descalers']}
            series={[{ label: 'Sales', values: [14, 6, 4, 3, 1], color: '#a78bfa' }]}
            height={200}
            showLegend={false}
          />
          <VisualChart
            type="bar"
            title="Units Sold Daily"
            labels={DAYS}
            series={[{ label: 'Units', values: [12, 31, 18, 44, 22, 38, 6], color: '#fbbf24' }]}
            height={200}
            showLegend={false}
            showGrid={false}
          />
        </div>
      </div>
    </div>
  )
}
