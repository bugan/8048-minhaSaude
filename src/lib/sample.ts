import type { GlucoseContext, Measurement } from './types'

export function sampleData(): Measurement[] {
  const out: Measurement[] = []
  const now = Date.now()
  const ctxs: GlucoseContext[] = ['jejum', 'pos-refeicao', 'antes-dormir']
  for (let d = 44; d >= 0; d--) {
    const base = now - d * 86_400_000
    const t = (h: number) => {
      const x = new Date(base)
      x.setHours(h, 0, 0, 0)
      return x.toISOString()
    }
    ctxs.forEach((c, i) => {
      const v = c === 'jejum' ? 88 + Math.random() * 22 : 110 + Math.random() * 50
      out.push({ id: crypto.randomUUID(), type: 'glucose', value: Math.round(v), timestamp: t([7, 14, 22][i]), context: c })
    })
    if (d % 3 === 0) {
      out.push({ id: crypto.randomUUID(), type: 'weight', value: +(84 - (44 - d) * 0.07 + Math.random() * 0.4).toFixed(1), timestamp: t(7) })
    }
  }
  return out
}
