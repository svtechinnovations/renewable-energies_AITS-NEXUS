import { clsx, type ClassValue } from 'clsx'

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs)
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount)
}

export function formatNumber(num: number): string {
  return new Intl.NumberFormat('en-IN').format(num)
}

/** Axis-friendly currency: ₹1.2L / ₹3.4Cr, so chart ticks stay short. */
export function formatCurrencyShort(amount: number): string {
  const n = Number.isFinite(amount) ? amount : 0
  const abs = Math.abs(n)
  if (abs >= 10000000) return `₹${(n / 10000000).toFixed(abs >= 100000000 ? 0 : 1)}Cr`
  if (abs >= 100000) return `₹${(n / 100000).toFixed(abs >= 1000000 ? 0 : 1)}L`
  if (abs >= 1000) return `₹${(n / 1000).toFixed(abs >= 10000 ? 0 : 1)}K`
  return `₹${Math.round(n)}`
}

export function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export function getRiskColor(level: string): string {
  switch (level) {
    case 'Healthy': return 'text-green-600 bg-green-50'
    case 'Slow Moving': return 'text-yellow-600 bg-yellow-50'
    case 'At Risk': return 'text-orange-600 bg-orange-50'
    case 'Dead Stock': return 'text-red-600 bg-red-50'
    default: return 'text-gray-600 bg-gray-50'
  }
}

export function getRiskDot(level: string): string {
  switch (level) {
    case 'Healthy': return 'bg-green-500'
    case 'Slow Moving': return 'bg-yellow-500'
    case 'At Risk': return 'bg-orange-500'
    case 'Dead Stock': return 'bg-red-500'
    default: return 'bg-gray-400'
  }
}
