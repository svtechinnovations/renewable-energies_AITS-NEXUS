'use client'

// TEMPORARY width probe — delete after use.
import VisualChart from '@/components/charts/VisualChart'

export default function WidthProbePage() {
  const widths = [260, 300, 340, 420]
  return (
    <div className="min-h-screen bg-slate-50 p-6 flex flex-wrap gap-4 items-start">
      {widths.map(w => (
        <div key={w} className="bg-white p-2" style={{ width: w }}>
          <p className="text-[11px] font-mono text-slate-500 mb-1">{w}px</p>
          <VisualChart
            type="doughnut"
            title="Risk Distribution"
            labels={['Healthy', 'Slow Moving', 'At Risk', 'Dead Stock']}
            series={[{ label: 'Products', values: [18, 6, 3, 2], color: '#34d399' }]}
            height={190}
            showValuesList
          />
        </div>
      ))}
    </div>
  )
}
