import { DEFAULT_GOALS, DEFAULT_SETTINGS } from './types'
import type { Goals, GlucoseContext, Measurement, Settings } from './types'
import { supabase } from './supabase'

export type Theme = 'system' | 'light' | 'dark'

interface Row {
  id: string
  type: 'glucose' | 'weight'
  value: number
  timestamp: string
  context: GlucoseContext | null
  note: string | null
}

const fromRow = (r: Row): Measurement => ({
  id: r.id, type: r.type, value: Number(r.value), timestamp: r.timestamp,
  context: r.context ?? undefined, note: r.note ?? undefined,
})
const toRow = (m: Measurement) => ({
  id: m.id, type: m.type, value: m.value, timestamp: m.timestamp,
  context: m.context ?? null, note: m.note ?? null,
})

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message)
  return res.data
}

export interface Snapshot { items: Measurement[]; settings: Settings; goals: Goals; theme: Theme }

const PAGE = 1000

export async function loadAll(): Promise<Snapshot> {
  const items: Measurement[] = []
  for (let from = 0; ; from += PAGE) {
    const rows = check(await supabase.from('measurements').select('id,type,value,timestamp,context,note')
      .order('timestamp', { ascending: true }).order('id').range(from, from + PAGE - 1)) as Row[]
    items.push(...rows.map(fromRow))
    if (rows.length < PAGE) break
  }
  const prefs = check(await supabase.from('user_prefs').select('settings,goals,theme').maybeSingle())
  return {
    items,
    settings: { ...DEFAULT_SETTINGS, ...(prefs?.settings as Partial<Settings>) },
    goals: { ...DEFAULT_GOALS, ...(prefs?.goals as Partial<Goals>) },
    theme: (prefs?.theme as Theme) ?? 'system',
  }
}

export async function putMeasurement(m: Measurement) { check(await supabase.from('measurements').upsert(toRow(m))) }

export async function putMeasurements(ms: Measurement[]) {
  for (let i = 0; i < ms.length; i += 500) check(await supabase.from('measurements').upsert(ms.slice(i, i + 500).map(toRow)))
}

export async function deleteMeasurement(id: string) { check(await supabase.from('measurements').delete().eq('id', id)) }

export async function clearMeasurements() {
  check(await supabase.from('measurements').delete().not('id', 'is', null))
}

export async function replaceMeasurements(ms: Measurement[]) {
  await clearMeasurements()
  await putMeasurements(ms)
}

/** Salva as preferências (só envia o campo informado; o resto mantém o valor atual). */
export async function saveKV(key: 'settings' | 'goals' | 'theme', value: unknown) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Sessão expirada.')
  check(await supabase.from('user_prefs').upsert({ user_id: user.id, [key]: value }))
}

// ---- Backup JSON ----
export interface Backup { app: 'minhasaude'; version: 1; exportedAt: string; measurements: Measurement[]; settings: Settings; goals: Goals }

export function buildBackup(items: Measurement[], settings: Settings, goals: Goals): Backup {
  return { app: 'minhasaude', version: 1, exportedAt: new Date().toISOString(), measurements: items, settings, goals }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function validMeasurement(m: unknown): m is Measurement {
  const x = m as Measurement
  return (
    !!x && typeof x.id === 'string' && UUID.test(x.id) && (x.type === 'glucose' || x.type === 'weight') &&
    typeof x.value === 'number' && Number.isFinite(x.value) &&
    typeof x.timestamp === 'string' && !Number.isNaN(Date.parse(x.timestamp))
  )
}

export function parseBackup(text: string): Backup {
  let data: Partial<Backup>
  try { data = JSON.parse(text) } catch { throw new Error('O arquivo não é um JSON válido.') }
  if (data.app !== 'minhasaude' || !Array.isArray(data.measurements)) throw new Error('Este arquivo não parece ser um backup da MinhaSaúde.')
  if (!data.measurements.every(validMeasurement)) throw new Error('O backup contém registros inválidos.')
  return {
    app: 'minhasaude', version: 1, exportedAt: data.exportedAt ?? '',
    measurements: data.measurements,
    settings: { ...DEFAULT_SETTINGS, ...data.settings },
    goals: { ...DEFAULT_GOALS, ...data.goals },
  }
}
