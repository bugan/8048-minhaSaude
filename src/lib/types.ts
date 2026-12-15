export type MeasurementType = 'glucose' | 'weight'

export type GlucoseContext =
  | 'jejum'
  | 'pre-refeicao'
  | 'pos-refeicao'
  | 'antes-dormir'
  | 'madrugada'

export interface Measurement {
  id: string
  type: MeasurementType
  value: number // mg/dL ou kg
  timestamp: string // ISO
  context?: GlucoseContext
  note?: string
}

export interface Settings {
  glucoseMin: number
  fastingMax: number // jejum, pré-refeição, madrugada
  postMax: number // pós-refeição, antes de dormir
}

export interface Goals {
  weightTarget: number | null
  weightDeadline: string | null // yyyy-mm-dd
  inRangeTarget: number // % de glicemias na faixa
  weeklyLogsTarget: number // registros por semana
}

export const CONTEXT_LABEL: Record<GlucoseContext, string> = {
  jejum: 'Jejum',
  'pre-refeicao': 'Pré-refeição',
  'pos-refeicao': 'Pós-refeição',
  'antes-dormir': 'Antes de dormir',
  madrugada: 'Madrugada',
}

export const DEFAULT_SETTINGS: Settings = { glucoseMin: 70, fastingMax: 99, postMax: 139 }
export const DEFAULT_GOALS: Goals = {
  weightTarget: null,
  weightDeadline: null,
  inRangeTarget: 80,
  weeklyLogsTarget: 7,
}
