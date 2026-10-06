/**
 * Chart.js module augmentation for the custom goal-line plugin registered by
 * components/charts/VisualChart.tsx.
 *
 * Kept in its own declaration file because `PluginOptionsByType` is exported
 * from the package root, so the augmentation must target the same module id.
 */
import type { ChartType, PluginOptionsByType } from 'chart.js'

export interface GoalLineOptions {
  enabled?: boolean
  value?: number
  label?: string
  color?: string
}

declare module 'chart.js' {
  interface PluginOptionsByType<TType extends ChartType> {
    goalLinePro?: GoalLineOptions
  }
}
