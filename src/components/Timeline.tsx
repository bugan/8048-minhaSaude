import type { Measurement, Settings } from '../lib/types'
import { CONTEXT_LABEL } from '../lib/types'
import { glucoseStatus } from '../lib/stats'

const STATUS = { ok: ['Na faixa', 'ok'], alta: ['Acima', 'alta'], baixa: ['Abaixo', 'baixa'] } as const

export function Timeline({ items, s, onEdit, onDelete }: { items: Measurement[]; s: Settings; onEdit: (m: Measurement) => void; onDelete: (id: string) => void }) {
  if (!items.length) return <p className="muted">Nenhum registro ainda. Adicione o primeiro ao lado ou carregue dados de exemplo.</p>
  const sorted = [...items].sort((a, b) => b.timestamp.localeCompare(a.timestamp))
  return (
    <ul className="timeline">
      {sorted.slice(0, 100).map((m) => {
        const st = m.type === 'glucose' ? STATUS[glucoseStatus(m, s)] : null
        return (
          <li key={m.id}>
            <span className="ico">{m.type === 'glucose' ? '🩸' : '⚖️'}</span>
            <div className="grow">
              <strong>{m.value} {m.type === 'glucose' ? 'mg/dL' : 'kg'}</strong>
              {st && <span className={`badge ${st[1]}`}>{st[0]}</span>}
              <div className="muted small">
                {new Date(m.timestamp).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}
                {m.context && ` · ${CONTEXT_LABEL[m.context]}`}
                {m.note && ` · ${m.note}`}
              </div>
            </div>
            <button className="link" onClick={() => onEdit(m)} aria-label="Editar">Editar</button>
            <button className="link danger" onClick={() => onDelete(m.id)} aria-label="Excluir">Excluir</button>
          </li>
        )
      })}
    </ul>
  )
}
