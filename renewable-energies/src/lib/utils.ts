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
