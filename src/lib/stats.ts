import type { Goals, GlucoseContext, Measurement, Settings } from './types'

const DAY = 86_400_000

export type Period = 7 | 30 | 90 | 365 | 0

export function filterPeriod(items: Measurement[], period: Period, now = Date.now()) {
  if (period === 0) return items
  return items.filter((m) => now - new Date(m.timestamp).getTime() <= period * DAY)
}

export function maxFor(context: GlucoseContext | undefined, s: Settings) {
  return context === 'pos-refeicao' || context === 'antes-dormir' ? s.postMax : s.fastingMax
}

export type GlucoseStatus = 'baixa' | 'ok' | 'alta'

export function glucoseStatus(m: Measurement, s: Settings): GlucoseStatus {
  if (m.value < s.glucoseMin) return 'baixa'
  return m.value > maxFor(m.context, s) ? 'alta' : 'ok'
}

export function summarize(values: number[]) {
  if (!values.length) return null
  const sum = values.reduce((a, b) => a + b, 0)
  return { avg: sum / values.length, min: Math.min(...values), max: Math.max(...values), n: values.length }
}

export function percentInRange(glucose: Measurement[], s: Settings) {
  if (!glucose.length) return null
  const ok = glucose.filter((m) => glucoseStatus(m, s) === 'ok').length
  return (ok / glucose.length) * 100
}

export function sortByTime(items: Measurement[]) {
  return [...items].sort((a, b) => a.timestamp.localeCompare(b.timestamp))
}

export function weightChange(weights: Measurement[]) {
  const sorted = sortByTime(weights)
  if (sorted.length < 2) return null
  return sorted[sorted.length - 1].value - sorted[0].value
}

export interface GoalProgress {
  label: string
  current: string
  target: string
  pct: number // 0..100
  done: boolean
  hint: string
}

function startOfWeek(now: number) {
  return now - 7 * DAY
}

export function goalProgress(all: Measurement[], g: Goals, s: Settings, now = Date.now()): GoalProgress[] {
  const out: GoalProgress[] = []
  const weights = sortByTime(all.filter((m) => m.type === 'weight'))

  if (g.weightTarget != null && weights.length) {
    const start = weights[0].value
    const cur = weights[weights.length - 1].value
    const total = Math.abs(start - g.weightTarget)
    const walked = start > g.weightTarget ? start - cur : cur - start
    const pct = total === 0 ? 100 : Math.max(0, Math.min(100, (walked / total) * 100))
    const done = pct >= 100
    let hint = done ? 'Meta atingida! 🎉' : `Faltam ${Math.abs(cur - g.weightTarget).toFixed(1)} kg.`
    if (!done && g.weightDeadline) {
      const days = Math.ceil((new Date(g.weightDeadline).getTime() - now) / DAY)
      hint += days >= 0 ? ` ${days} dia(s) restantes.` : ' Prazo vencido — que tal ajustar a meta?'
    }
    out.push({ label: 'Peso-alvo', current: `${cur.toFixed(1)} kg`, target: `${g.weightTarget} kg`, pct, done, hint })
  }

  const recentGlucose = all.filter((m) => m.type === 'glucose' && now - new Date(m.timestamp).getTime() <= 30 * DAY)
  const inRange = percentInRange(recentGlucose, s)
  if (inRange != null) {
    const pct = Math.min(100, (inRange / g.inRangeTarget) * 100)
    const done = inRange >= g.inRangeTarget
    out.push({
      label: 'Glicemia na faixa (30 dias)',
      current: `${inRange.toFixed(0)}%`,
      target: `${g.inRangeTarget}%`,
      pct,
      done,
      hint: done ? 'Ótimo controle neste mês! 👏' : 'Cada medição dentro da faixa te aproxima da meta.',
    })
  }

  const week = all.filter((m) => m.timestamp >= new Date(startOfWeek(now)).toISOString()).length
  const pct = Math.min(100, (week / g.weeklyLogsTarget) * 100)
  const done = week >= g.weeklyLogsTarget
  out.push({
    label: 'Registros na semana',
    current: String(week),
    target: String(g.weeklyLogsTarget),
    pct,
    done,
    hint: done ? 'Constância em dia! 💪' : `Faltam ${g.weeklyLogsTarget - week} registro(s) esta semana.`,
  })
  return out
}
