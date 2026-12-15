import type { Goals, Settings } from '../lib/types'
import type { GoalProgress } from '../lib/stats'

export function GoalCards({ progress }: { progress: GoalProgress[] }) {
  return (
    <div className="goals">
      {progress.map((g) => (
        <div key={g.label} className={`goal ${g.done ? 'done' : ''}`}>
          <div className="between"><strong>{g.label}</strong><span>{g.current} / {g.target}</span></div>
          <div className="bar" role="progressbar" aria-valuenow={Math.round(g.pct)} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${g.pct}%` }} /></div>
          <div className="muted small">{g.done ? '✅ ' : ''}{g.hint}</div>
        </div>
      ))}
    </div>
  )
}

interface Props { goals: Goals; settings: Settings; onGoals: (g: Goals) => void; onSettings: (s: Settings) => void }

export function SettingsPanel({ goals, settings, onGoals, onSettings, open, onClose }: Props & { open: boolean; onClose: () => void }) {
  const num = (v: string) => (v === '' ? NaN : Number(v.replace(',', '.')))
  if (!open) return null
  return (
    <section className="card settings-panel" id="settings-panel">
      <div className="between">
        <h2>Metas e faixas-alvo</h2>
        <button className="link" onClick={onClose}>Fechar ✕</button>
      </div>
      {open && (
        <div className="grid2">
          <label>Peso-alvo (kg)
            <input inputMode="decimal" value={goals.weightTarget ?? ''} onChange={(e) => { const n = num(e.target.value); onGoals({ ...goals, weightTarget: Number.isNaN(n) ? null : n }) }} />
          </label>
          <label>Prazo da meta de peso
            <input type="date" value={goals.weightDeadline ?? ''} onChange={(e) => onGoals({ ...goals, weightDeadline: e.target.value || null })} />
          </label>
          <label>Meta: % na faixa
            <input type="number" min={1} max={100} value={goals.inRangeTarget} onChange={(e) => onGoals({ ...goals, inRangeTarget: Math.max(1, Math.min(100, Number(e.target.value) || 1)) })} />
          </label>
          <label>Meta: registros/semana
            <input type="number" min={1} max={50} value={goals.weeklyLogsTarget} onChange={(e) => onGoals({ ...goals, weeklyLogsTarget: Math.max(1, Number(e.target.value) || 1) })} />
          </label>
          <label>Glicemia mínima (mg/dL)
            <input type="number" value={settings.glucoseMin} onChange={(e) => onSettings({ ...settings, glucoseMin: Number(e.target.value) })} />
          </label>
          <label>Máx. jejum / pré-refeição
            <input type="number" value={settings.fastingMax} onChange={(e) => onSettings({ ...settings, fastingMax: Number(e.target.value) })} />
          </label>
          <label>Máx. pós-refeição / dormir
            <input type="number" value={settings.postMax} onChange={(e) => onSettings({ ...settings, postMax: Number(e.target.value) })} />
          </label>
          <p className="muted small full">Faixas padrão são referências gerais; defina as indicadas pelo seu médico.</p>
        </div>
      )}
    </section>
  )
}
