import { createContext } from 'react'
import type { PlotOutput } from './kernel-plot-reference.js'

export type TextOutput = { outputId: string; text: string }
export const KernelResultReferenceContext = createContext<{
  plot: (output: PlotOutput) => void
  text: (output: TextOutput, explain: boolean) => void
} | undefined>(undefined)
