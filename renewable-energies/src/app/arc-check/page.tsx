'use client'

// TEMPORARY arc-chart isolate — delete after use.
import VisualChart from '@/components/charts/VisualChart'

const LABELS = ['A', 'B', 'C']
const VALUES = [30, 20, 10]

export default function ArcCheckPage() {
  return (
    <div className="min-h-screen bg-white p-6 grid grid-cols-2 gap-4" style={{ maxWidth: 900 }}>
      <VisualChart type="pie" title="pie" labels={LABELS} series={[{ label: 'S', values: VALUES, color: '#34d399' }]} height={200} />
      <VisualChart type="doughnut" title="doughnut" labels={LABELS} series={[{ label: 'S', values: VALUES, color: '#34d399' }]} height={200} />
      <VisualChart type="polarArea" title="polarArea" labels={LABELS} series={[{ label: 'S', values: VALUES, color: '#34d399' }]} height={200} />
      <VisualChart type="bar" title="bar control" labels={LABELS} series={[{ label: 'S', values: VALUES, color: '#34d399' }]} height={200} />
    </div>
  )
}
