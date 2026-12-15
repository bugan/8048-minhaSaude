import { useState } from 'react'
import type { GlucoseContext, Measurement, MeasurementType } from '../lib/types'
import { CONTEXT_LABEL } from '../lib/types'

function nowLocal() {
  const d = new Date()
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
  return d.toISOString().slice(0, 16)
}

interface Props {
  editing: Measurement | null
  onSave: (m: Omit<Measurement, 'id'> & { id?: string }) => void
  onCancel: () => void
}

export function EntryForm({ editing, onSave, onCancel }: Props) {
  const [type, setType] = useState<MeasurementType>(editing?.type ?? 'glucose')
  const [value, setValue] = useState(editing ? String(editing.value) : '')
  const [when, setWhen] = useState(
    editing ? new Date(new Date(editing.timestamp).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : nowLocal(),
  )
  const [context, setContext] = useState<GlucoseContext>(editing?.context ?? 'jejum')
  const [note, setNote] = useState(editing?.note ?? '')
  const [error, setError] = useState('')

  function submit(e: React.FormEvent) {
    e.preventDefault()
    const v = Number(value.replace(',', '.'))
    const [min, max] = type === 'glucose' ? [20, 600] : [20, 400]
    if (!Number.isFinite(v) || v < min || v > max) {
      setError(`Informe um valor entre ${min} e ${max} ${type === 'glucose' ? 'mg/dL' : 'kg'}.`)
      return
    }
    setError('')
    onSave({
      id: editing?.id,
      type,
      value: v,
      timestamp: new Date(when).toISOString(),
      context: type === 'glucose' ? context : undefined,
      note: note.trim() || undefined,
    })
    if (!editing) {
      setValue('')
      setNote('')
      setWhen(nowLocal())
    }
  }

  return (
    <form className="card form" onSubmit={submit}>
      <h2>{editing ? 'Editar registro' : 'Novo registro'}</h2>
      <div className="seg" role="radiogroup" aria-label="Tipo de medição">
        {(['glucose', 'weight'] as const).map((t) => (
          <button key={t} type="button" role="radio" aria-checked={type === t} className={type === t ? 'on' : ''} onClick={() => setType(t)} disabled={!!editing}>
            {t === 'glucose' ? '🩸 Glicemia' : '⚖️ Peso'}
          </button>
        ))}
      </div>
      <label>
        {type === 'glucose' ? 'Glicemia (mg/dL)' : 'Peso (kg)'}
        <input inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value)} placeholder={type === 'glucose' ? 'ex.: 95' : 'ex.: 78,4'} required />
      </label>
      {type === 'glucose' && (
        <label>
          Momento
          <select value={context} onChange={(e) => setContext(e.target.value as GlucoseContext)}>
            {Object.entries(CONTEXT_LABEL).map(([k, l]) => (
              <option key={k} value={k}>{l}</option>
            ))}
          </select>
        </label>
      )}
      <label>
        Data e hora
        <input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} required />
      </label>
      <label>
        Nota (opcional)
        <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={120} />
      </label>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="row">
        <button className="primary" type="submit">{editing ? 'Salvar' : 'Adicionar'}</button>
        {editing && <button type="button" onClick={onCancel}>Cancelar</button>}
      </div>
    </form>
  )
}
