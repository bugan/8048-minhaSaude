// Leitura do IndexedDB antigo (antes do Supabase), usada só para migrar dados para a conta.
import Dexie from 'dexie'
import type { Goals, Measurement, Settings } from './types'

interface KV { key: string; value: unknown }

export async function loadLegacy(): Promise<{ items: Measurement[]; settings?: Partial<Settings>; goals?: Partial<Goals> }> {
  if (!(await Dexie.exists('minhasaude'))) return { items: [] }
  const db = new Dexie('minhasaude')
  try {
    await db.open()
    if (!db.tables.some((t) => t.name === 'measurements')) return { items: [] }
    const items = (await db.table<Measurement>('measurements').toArray())
    const kv = db.tables.some((t) => t.name === 'kv') ? db.table<KV, string>('kv') : null
    const [s, g] = kv ? await Promise.all([kv.get('settings'), kv.get('goals')]) : [undefined, undefined]
    return { items, settings: s?.value as Partial<Settings>, goals: g?.value as Partial<Goals> }
  } finally {
    db.close()
  }
}
