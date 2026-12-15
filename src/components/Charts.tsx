import { CartesianGrid, Line, LineChart, ReferenceArea, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { Goals, Measurement, Settings } from '../lib/types'
import { glucoseStatus, sortByTime } from '../lib/stats'

const fmt = (t: number) => new Date(t).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
const fmtFull = (t: number) => new Date(t).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })

export function GlucoseChart({ data, s }: { data: Measurement[]; s: Settings }) {
  const pts = sortByTime(data).map((m) => ({ t: new Date(m.timestamp).getTime(), v: m.value, st: glucoseStatus(m, s) }))
  if (!pts.length) return <p className="muted">Sem glicemias neste período.</p>
  const top = Math.max(200, ...pts.map((p) => p.v + 10))
  return (
    <ResponsiveContainer width="100%" height={260}>
      <LineChart data={pts} margin={{ top: 8, right: 12, bottom: 0, left: -12 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#8884" />
        <ReferenceArea y1={s.glucoseMin} y2={s.postMax} fill="#2e9e5b" fillOpacity={0.1} />
        <ReferenceLine y={s.fastingMax} stroke="#2e9e5b" strokeDasharray="4 4" />
        <XAxis dataKey="t" type="number" scale="time" domain={['dataMin', 'dataMax']} tickFormatter={fmt} />
        <YAxis domain={[40, top]} />
        <Tooltip labelFormatter={(t) => fmtFull(Number(t))} formatter={(v) => [`${v} mg/dL`, 'Glicemia']} />
        <Line
          dataKey="v"
          stroke="#c0392b"
          strokeWidth={2}
          dot={(p: { cx?: number; cy?: number; payload?: { st: string }; index?: number }) => {
            const bad = p.payload?.st !== 'ok'
            return <circle key={p.index} cx={p.cx} cy={p.cy} r={bad ? 5 : 3} fill={bad ? '#c76a00' : '#c0392b'} stroke="#fff" strokeWidth={bad ? 1.5 : 0} />
          }}
        />
      </LineChart>
    </ResponsiveContainer>
  )
}

export function WeightChart({ data, goals }: { data: Measurement[]; goals: Goals }) {
  const pts = sortByTime(data).map((m) => ({ t: new Date(m.timestamp).getTime(), v: m.value }))
  if (!pts.length) return <p className="muted">Sem pesagens neste período.</p>
  const vals = pts.map((p) => p.v).concat(goals.weightTarget ?? [])
  return (
    <ResponsiveContainer width="100%" height={220}>
      <LineChart data={pts} margin={{ top: 8, right: 12, bottom: 0, left: -12 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#8884" />
        <XAxis dataKey="t" type="number" scale="time" domain={['dataMin', 'dataMax']} tickFormatter={fmt} />
        <YAxis domain={[Math.floor(Math.min(...vals) - 1), Math.ceil(Math.max(...vals) + 1)]} />
        <Tooltip labelFormatter={(t) => fmtFull(Number(t))} formatter={(v) => [`${v} kg`, 'Peso']} />
        {goals.weightTarget != null && <ReferenceLine y={goals.weightTarget} stroke="#2e9e5b" strokeDasharray="4 4" label={{ value: 'meta', fill: '#2e9e5b', position: 'insideTopRight' }} />}
        <Line dataKey="v" stroke="#2f6fdb" strokeWidth={2} dot={{ r: 3 }} />
      </LineChart>
    </ResponsiveContainer>
  )
}
