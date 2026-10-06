'use client'

/**
 * VisualChart — a native reimplementation of the Framer "ChartJS Pro Card".
 *
 * The Framer module could not be used directly: it imports `addPropertyControls`
 * from the "framer" canvas runtime (which does not exist in a Next.js app) and
 * its entire API is Framer property controls. The charting itself is Chart.js,
 * so this component keeps that engine and reproduces the card's behaviour:
 *
 *   - 6 chart types (bar / line / pie / doughnut / radar / polarArea)
 *   - dark card surface, rounded corners, soft shadow, hover lift
 *   - optional dashed goal line with label (bar + line only)
 *   - up to 5 datasets, plus auto hue palette for arc charts
 *   - container-responsive stacking (charts stay side-by-side on wide cards)
 *
 * Only the pieces the dashboard actually needs are enabled, to keep the
 * client bundle small; the rest of Chart.js is tree-shaken away.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Chart as ChartJS,
  BarController,
  LineController,
  DoughnutController,
  PieController,
  RadarController,
  PolarAreaController,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  CategoryScale,
  LinearScale,
  RadialLinearScale,
  Tooltip,
  Legend,
  Filler,
  type ChartConfiguration,
  type ChartOptions,
  type Plugin,
} from 'chart.js'

ChartJS.register(
  BarController, LineController, DoughnutController, PieController,
  RadarController, PolarAreaController,
  BarElement, LineElement, PointElement, ArcElement,
  CategoryScale, LinearScale, RadialLinearScale,
  Tooltip, Legend, Filler
)

/* ------------------------------------------------------------------ *
 * Goal line plugin (ported from the Framer module)
 * ------------------------------------------------------------------ */

interface GoalOptions {
  enabled?: boolean
  value?: number
  label?: string
  color?: string
}

const GOAL_PLUGIN_ID = 'goalLinePro'

const goalLinePlugin: Plugin = {
  id: GOAL_PLUGIN_ID,
  afterDatasetsDraw(chart, _args, opts) {
    const o = (opts ?? {}) as GoalOptions
    if (!o.enabled) return

    const type = (chart.config as { type?: string }).type
    if (type !== 'bar' && type !== 'line') return

    const yScale = chart.scales?.y
    const area = chart.chartArea
    const ctx = chart.ctx
    if (!yScale || !area || !ctx) return

    const value = Number(o.value)
    if (!Number.isFinite(value)) return

    const y = yScale.getPixelForValue(value)
    if (!Number.isFinite(y)) return

    const { left, right, top, bottom } = area
    if (y < top || y > bottom) return

    ctx.save()
    ctx.beginPath()
    ctx.rect(left, top, right - left, bottom - top)
    ctx.clip()

    ctx.lineWidth = 2
    ctx.strokeStyle = o.color ?? 'rgba(255,255,255,0.86)'
    ctx.setLineDash([6, 4])
    ctx.beginPath()
    ctx.moveTo(left, y)
    ctx.lineTo(right, y)
    ctx.stroke()

    if (o.label) {
      ctx.setLineDash([])
      ctx.fillStyle = o.color ?? 'rgba(255,255,255,0.86)'
      ctx.font = '650 12px system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial'
      ctx.textAlign = 'right'
      ctx.textBaseline = 'bottom'
      ctx.fillText(o.label, right - 6, y - 6)
    }

    ctx.restore()
  },
}

/* ------------------------------------------------------------------ *
 * Helpers
 * ------------------------------------------------------------------ */

const DEFAULTS = {
  background: '#0b1220',
  text: '#ffffff',
  muted: 'rgba(255,255,255,0.72)',
  grid: 'rgba(255,255,255,0.08)',
  border: 'rgba(255,255,255,0.08)',
}

/** Auto hue palette seeded from the first series colour (from the Framer module). */
function buildHuePalette(count: number, seed = '#34d399'): string[] {
  const hex = seed.replace('#', '')
  const full = hex.length === 3 ? hex.split('').map(c => c + c).join('') : hex
  if (full.length !== 6) return new Array(count).fill(seed)

  const r = parseInt(full.slice(0, 2), 16) / 255
  const g = parseInt(full.slice(2, 4), 16) / 255
  const b = parseInt(full.slice(4, 6), 16) / 255

  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const d = max - min
  const l = (max + min) / 2
  let h = 0
  let s = 0

  if (d !== 0) {
    s = d / (1 - Math.abs(2 * l - 1))
    if (max === r) h = ((g - b) / d) % 6
    else if (max === g) h = (b - r) / d + 2
    else h = (r - g) / d + 4
    h *= 60
    if (h < 0) h += 360
  }

  const toHex = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0')

  return Array.from({ length: Math.max(1, count) }, (_, i) => {
    const t = count === 1 ? 0 : i / (count - 1)
    const hh = (h + 42 * i) % 360
    const ss = Math.max(0.35, Math.min(0.92, s * 0.92 + 0.08))
    const ll = Math.max(0.28, Math.min(0.72, l * (0.88 + 0.18 * Math.sin(t * Math.PI))))

    const c = (1 - Math.abs(2 * ll - 1)) * ss
    const x = c * (1 - Math.abs(((hh / 60) % 2) - 1))
    const m = ll - c / 2
    let rr = 0, gg = 0, bb = 0
    if (hh < 60) { rr = c; gg = x }
    else if (hh < 120) { rr = x; gg = c }
    else if (hh < 180) { gg = c; bb = x }
    else if (hh < 240) { gg = x; bb = c }
    else if (hh < 300) { rr = x; bb = c }
    else { rr = c; bb = x }

    return `#${toHex((rr + m) * 255)}${toHex((gg + m) * 255)}${toHex((bb + m) * 255)}`
  })
}

function withAlpha(color: string, alpha: number): string {
  const hex = color.replace('#', '').trim()
  if (hex.length !== 3 && hex.length !== 6) return `rgba(255,255,255,${alpha})`
  const full = hex.length === 3 ? hex.split('').map(c => c + c).join('') : hex
  const r = parseInt(full.slice(0, 2), 16)
  const g = parseInt(full.slice(2, 4), 16)
  const b = parseInt(full.slice(4, 6), 16)
  return `rgba(${r},${g},${b},${alpha})`
}

/* ------------------------------------------------------------------ *
 * Component
 * ------------------------------------------------------------------ */

export type ChartType = 'bar' | 'line' | 'pie' | 'doughnut' | 'radar' | 'polarArea'

export interface ChartSeries {
  label: string
  values: number[]
  color: string
}

export interface VisualChartProps {
  type: ChartType
  title?: string
  description?: string
  labels: string[]
  series: ChartSeries[]
  /** Formats values in the tooltip and on the value axis */
  formatValue?: (v: number) => string
  goal?: { value: number; label?: string; color?: string }
  showLegend?: boolean
  showGrid?: boolean
  /** Fixed height in px — the card does not stretch to fill its parent */
  height?: number
  /** Hides axes/grid and shrinks chrome, for compact inline charts */
  compact?: boolean
  /** Keep the horizontal bar list beside arc charts (values list) */
  showValuesList?: boolean
  /** Controls popup animation from base axis on mount / open. Defaults to true. */
  animate?: boolean
}

export default function VisualChart({
  type,
  title,
  description,
  labels,
  series,
  formatValue,
  goal,
  showLegend = true,
  showGrid = true,
  height = 220,
  compact = false,
  showValuesList = false,
  animate = true,
}: VisualChartProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const chartRef = useRef<ChartJS | null>(null)
  const wrapRef = useRef<HTMLDivElement | null>(null)
  const [narrow, setNarrow] = useState(false)

  const isArc = type === 'pie' || type === 'doughnut' || type === 'polarArea'
  const isCartesian = type === 'bar' || type === 'line'
  const showSideList = isArc && showValuesList && !compact

  /** Shared so the values list and the arcs always use identical colours. */
  const palette = useMemo(
    () => buildHuePalette(Math.max(labels.length, 1), series[0]?.color ?? '#34d399'),
    [labels.length, series]
  )

  const fmt = useCallback(
    (v: number) => (formatValue ? formatValue(v) : String(v)),
    [formatValue]
  )

  /* Container-responsive: below this width the value list moves to a
     full-width 2-column grid so labels are never truncated. */
  useEffect(() => {
    const el = wrapRef.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(([entry]) => setNarrow(entry.contentRect.width < 760))
    ro.observe(el)
    setNarrow(el.offsetWidth < 760)
    return () => ro.disconnect()
  }, [])

  const config = useMemo<ChartConfiguration>(() => {
    const datasets = isArc
      ? [{
          label: series[0]?.label ?? 'Series',
          data: series[0]?.values ?? [],
          backgroundColor: labels.map((_, i) => withAlpha(palette[i] ?? '#34d399', 0.86)),
          hoverBackgroundColor: labels.map((_, i) => withAlpha(palette[i] ?? '#34d399', 0.98)),
          borderColor: DEFAULTS.background,
          borderWidth: 2,
          hoverOffset: 8,
        }]
      : series.map((s, si) => ({
          label: s.label,
          data: s.values,
          backgroundColor: type === 'line' || type === 'radar' ? withAlpha(s.color, 0.14) : s.color,
          borderColor: si === 0 ? s.color : s.color,
          borderWidth: 2,
          tension: type === 'line' ? 0.35 : 0,
          pointRadius: type === 'line' || type === 'radar' ? 3 : 0,
          pointHoverRadius: type === 'line' ? 5 : 0,
          fill: (type === 'line' || type === 'radar') ? 'origin' : false,
          borderRadius: type === 'bar' ? 6 : 0,
          maxBarThickness: 34,
        }))

    /* The value list already labels every segment, so the legend is redundant. */
    const legendVisible = showLegend && !compact && !showSideList && !isArc
    const tickColor = compact ? 'transparent' : DEFAULTS.muted

    const isBar = type === 'bar'
    const isLine = type === 'line'

    // Tailored animation per chart family
    const animationConfig: any = animate
      ? isBar
        ? {
            duration: 1000,
            easing: 'easeOutBack' as const,
            delay: (ctx: any) => {
              if (ctx.type === 'data' && ctx.mode === 'default') {
                return ctx.dataIndex * 75 + (ctx.datasetIndex || 0) * 100
              }
              return 0
            },
          }
        : isArc
        ? {
            animateRotate: true,
            animateScale: true,
            duration: 950,
            easing: 'easeOutQuart' as const,
          }
        : isLine
        ? {
            duration: 900,
            easing: 'easeOutQuart' as const,
          }
        : {
            duration: 800,
            easing: 'easeOutQuart' as const,
          }
      : false

    // Tailored element property animations
    const animationsConfig: any = animate
      ? isBar
        ? {
            y: {
              type: 'number' as const,
              easing: 'easeOutBack' as const,
              duration: 1000,
              from: (ctx: any) => {
                if (ctx.type === 'data') {
                  const vScale = ctx.chart.scales?.y
                  return vScale ? vScale.getBasePixel() : undefined
                }
                return undefined
              },
              delay: (ctx: any) => {
                if (ctx.type === 'data' && ctx.mode === 'default') {
                  return ctx.dataIndex * 75 + (ctx.datasetIndex || 0) * 100
                }
                return 0
              },
            },
            base: {
              duration: 0,
            },
          }
        : isLine
        ? {
            y: {
              type: 'number' as const,
              easing: 'easeOutCubic' as const,
              duration: 850,
              delay: (ctx: any) => {
                if (ctx.type === 'data' && ctx.mode === 'default') {
                  return ctx.dataIndex * 65 + (ctx.datasetIndex || 0) * 90
                }
                return 0
              },
            },
            pointRadius: {
              type: 'number' as const,
              easing: 'easeOutBack' as const,
              duration: 600,
              delay: (ctx: any) => {
                if (ctx.type === 'data' && ctx.mode === 'default') {
                  return ctx.dataIndex * 65 + 280
                }
                return 0
              },
            },
          }
        : undefined
      : undefined

    const base: ChartOptions = {
      responsive: true,
      maintainAspectRatio: false,
      animation: animationConfig,
      animations: animationsConfig,
      layout: { padding: 4 },
      plugins: {
        legend: {
          display: legendVisible,
          position: 'top',
          labels: {
            color: DEFAULTS.muted,
            boxWidth: 10,
            boxHeight: 10,
            usePointStyle: true,
            pointStyle: 'circle',
            padding: 16,
            font: { size: 11 },
          },
        },
        tooltip: {
          enabled: !compact,
          backgroundColor: 'rgba(8,14,26,0.96)',
          borderColor: 'rgba(255,255,255,0.12)',
          borderWidth: 1,
          padding: 10,
          cornerRadius: 8,
          titleColor: '#ffffff',
          bodyColor: 'rgba(255,255,255,0.85)',
          titleFont: { size: 12, weight: 600 },
          bodyFont: { size: 12 },
          callbacks: {
            label: ctx => {
              const raw = ctx.parsed
              const value = typeof raw === 'object' && raw !== null
                ? (raw as { y?: number; r?: number }).y ?? (raw as { r?: number }).r ?? 0
                : Number(raw)
              const name = ctx.dataset.label ? `${ctx.dataset.label}: ` : ''
              return `${name}${fmt(value)}`
            },
          },
        },
        [GOAL_PLUGIN_ID]: {
          enabled: Boolean(goal) && isCartesian,
          value: goal?.value ?? 0,
          label: goal?.label,
          color: goal?.color ?? 'rgba(255,255,255,0.86)',
        },
      },
    }

    if (isCartesian) {
      base.interaction = { mode: 'nearest', intersect: false }
      base.scales = {
        x: {
          display: !compact,
          grid: { display: showGrid && !compact, color: DEFAULTS.grid },
          ticks: { color: tickColor, font: { size: 11 } },
          border: { display: false },
        },
        y: {
          display: !compact,
          beginAtZero: true,
          grid: { display: showGrid && !compact, color: DEFAULTS.grid },
          border: { display: false },
          ticks: {
            color: tickColor,
            font: { size: 11 },
            maxTicksLimit: 5,
            callback: v => fmt(Number(v)),
          },
        },
      }
    } else if (type === 'radar' || type === 'polarArea') {
      base.scales = {
        r: {
          grid: { color: DEFAULTS.grid },
          angleLines: { color: DEFAULTS.grid },
          pointLabels: { color: DEFAULTS.muted, font: { size: 11 } },
          ticks: {
            display: !compact,
            color: tickColor,
            backdropColor: 'transparent',
            callback: v => fmt(Number(v)),
          },
        },
      }
    }

    return {
      type,
      data: { labels, datasets } as ChartConfiguration['data'],
      options: base,
      plugins: [goalLinePlugin],
    }
  }, [type, labels, series, goal, showLegend, showGrid, compact, isArc, isCartesian, showSideList, fmt, palette, animate])

  /* Create once, then update in place on prop changes. */
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    if (!chartRef.current) {
      chartRef.current = new ChartJS(canvas, config)
    } else {
      const chart = chartRef.current
      if ((chart.config as { type?: string }).type !== config.type) {
        chart.destroy()
        chartRef.current = new ChartJS(canvas, config)
      } else {
        chart.data.labels = config.data.labels
        chart.data.datasets = config.data.datasets
        chart.options = config.options as ChartOptions
        chart.update()
      }
    }
  }, [config])

  useEffect(() => () => {
    chartRef.current?.destroy()
    chartRef.current = null
  }, [])

  const total = series[0]?.values.reduce((s, v) => s + v, 0) ?? 0
  return (
    <div
      ref={wrapRef}
      className="rounded-2xl ring-1 ring-white/10 shadow-[0_10px_30px_rgba(0,0,0,0.25)] px-4 py-4 transition-transform duration-200 hover:-translate-y-0.5"
      style={{ background: DEFAULTS.background }}
    >
      {(title || description) && (
        <div className="mb-3">
          {title && (
            <h3 className="text-[13.5px] font-semibold tracking-tight text-white leading-tight">
              {title}
            </h3>
          )}
          {description && (
            <p className="text-[11.5px] mt-1 leading-snug" style={{ color: DEFAULTS.muted }}>
              {description}
            </p>
          )}
        </div>
      )}

      {showSideList ? (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
          {/* Narrow: stacked full-width rows so no label is ever clipped.
              Wide: a slim side column beside the arc. */}
          <ul className={narrow ? 'w-full space-y-1.5' : 'space-y-2 sm:w-[172px] sm:shrink-0'}>
            {labels.map((label, i) => (
              <li key={`${label}-${i}`} className="flex items-center justify-between gap-3 min-w-0">
                <span className="flex items-center gap-1.5 min-w-0">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ background: palette[i] }}
                  />
                  <span className="text-[11.5px] truncate" style={{ color: DEFAULTS.muted }}>
                    {label}
                  </span>
                </span>
                <span className="text-[11.5px] font-semibold text-white tabular-nums shrink-0">
                  {fmt(series[0]?.values[i] ?? 0)}
                </span>
              </li>
            ))}
          </ul>

          {/*
            Fixed height AND a minimum width: inside a flex row, `width: 100%`
            plus `flex: 1` can resolve to zero, which made Chart.js render an
            invisible canvas. The basis is explicit so the box always measures.
          */}
          <div
            className="relative min-w-0 w-full sm:w-auto sm:flex-1"
            style={{ height, minHeight: 140, minWidth: 160 }}
          >
            <canvas ref={canvasRef} />
          </div>
        </div>
      ) : (
        <div className="relative w-full" style={{ height }}>
          <canvas ref={canvasRef} />
        </div>
      )}

      {showSideList && total > 0 && (
        <p className="mt-3 text-[11px] tabular-nums" style={{ color: DEFAULTS.muted }}>
          Total: <span className="text-white font-semibold">{fmt(total)}</span>
        </p>
      )}
    </div>
  )
}
