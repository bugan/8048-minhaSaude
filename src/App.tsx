import { useEffect, useMemo, useRef, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './lib/supabase'
import { loadLegacy } from './lib/legacy'
import { Auth } from './components/Auth'
import { buildBackup, clearMeasurements, deleteMeasurement, loadAll, parseBackup, putMeasurement, putMeasurements, replaceMeasurements, saveKV } from './lib/db'
import type { Theme } from './lib/db'
import { EntryForm } from './components/EntryForm'
import { GlucoseChart, WeightChart } from './components/Charts'
import { Timeline } from './components/Timeline'
import { GoalCards, SettingsPanel } from './components/GoalsPanel'
import { DEFAULT_GOALS, DEFAULT_SETTINGS } from './lib/types'
import type { Goals, Measurement, Settings } from './lib/types'
import { filterPeriod, goalProgress, percentInRange, summarize, weightChange } from './lib/stats'
import type { Period } from './lib/stats'
import { sampleData } from './lib/sample'

const PERIODS: [Period, string][] = [[7, '7 dias'], [30, '30 dias'], [90, '90 dias'], [365, '1 ano'], [0, 'Tudo']]

export default function App() {
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])
  if (session === undefined) return <div className="app"><p className="muted" role="status">Carregando…</p></div>
  if (!session) return <Auth />
  return <Dashboard key={session.user.id} email={session.user.email ?? ''} />
}

function Dashboard({ email }: { email: string }) {
  const [items, setItems] = useState<Measurement[]>([])
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS)
  const [goals, setGoals] = useState<Goals>(DEFAULT_GOALS)
  const [period, setPeriod] = useState<Period>(30)
  const [show, setShow] = useState<'all' | 'glucose' | 'weight'>('all')
  const [editing, setEditing] = useState<Measurement | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [theme, setTheme] = useState<Theme>('system')
  const [loaded, setLoaded] = useState(false)
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    loadAll()
      .then((s) => { setItems(s.items); setSettings(s.settings); setGoals(s.goals); setTheme(s.theme) })
      .then(() => setLoaded(true))
      .catch(() => setMsg({ kind: 'err', text: 'Não foi possível carregar seus dados do servidor. Recarregue a página.' }))
  }, [])

  // só grava configurações depois de carregar, para não sobrescrever com os padrões
  useEffect(() => { if (loaded) saveKV('settings', settings).catch(() => {}) }, [settings, loaded])
  useEffect(() => { if (loaded) saveKV('goals', goals).catch(() => {}) }, [goals, loaded])
  useEffect(() => { if (loaded) saveKV('theme', theme).catch(() => {}) }, [theme, loaded])
  useEffect(() => {
    if (theme === 'system') document.documentElement.removeAttribute('data-theme')
    else document.documentElement.setAttribute('data-theme', theme)
  }, [theme])

  const persist = (p: Promise<unknown>) =>
    p.catch(() => setMsg({ kind: 'err', text: 'Falha ao salvar no servidor. Verifique sua conexão e tente de novo.' }))

  function exportBackup() {
    const blob = new Blob([JSON.stringify(buildBackup(items, settings, goals), null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `minhasaude-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(a.href)
    setMsg({ kind: 'ok', text: `Backup exportado (${items.length} registros).` })
  }

  async function importBackup(file: File) {
    try {
      const b = parseBackup(await file.text())
      if (!confirm(`Importar ${b.measurements.length} registros? Isso SUBSTITUI os dados atuais.`)) return
      await replaceMeasurements(b.measurements)
      setItems(b.measurements); setSettings(b.settings); setGoals(b.goals)
      setMsg({ kind: 'ok', text: `Backup importado (${b.measurements.length} registros).` })
    } catch (e) {
      setMsg({ kind: 'err', text: e instanceof Error ? e.message : 'Falha ao importar o backup.' })
    }
  }

  async function importLegacy() {
    try {
      const l = await loadLegacy()
      if (!l.items.length) { setMsg({ kind: 'err', text: 'Nenhum dado local encontrado neste navegador.' }); return }
      if (!confirm(`Enviar ${l.items.length} registros locais para a sua conta?`)) return
      const known = new Set(items.map((m) => m.id))
      const novos = l.items.filter((m) => !known.has(m.id))
      await putMeasurements(novos)
      setItems((p) => [...p, ...novos])
      setMsg({ kind: 'ok', text: `${novos.length} registros locais enviados para a conta.` })
    } catch (e) {
      setMsg({ kind: 'err', text: e instanceof Error ? e.message : 'Falha ao importar dados locais.' })
    }
  }

  const nextTheme: Record<Theme, Theme> = { system: 'light', light: 'dark', dark: 'system' }
  const themeLabel: Record<Theme, string> = { system: '🖥️ Auto', light: '☀️ Claro', dark: '🌙 Escuro' }

  const inPeriod = useMemo(() => filterPeriod(items, period), [items, period])
  const glucose = inPeriod.filter((m) => m.type === 'glucose')
  const weight = inPeriod.filter((m) => m.type === 'weight')
  const gSum = summarize(glucose.map((m) => m.value))
  const inRange = percentInRange(glucose, settings)
  const wChange = weightChange(weight)
  const progress = useMemo(() => goalProgress(items, goals, settings), [items, goals, settings])
  const lastW = [...items].filter((m) => m.type === 'weight').sort((a, b) => b.timestamp.localeCompare(a.timestamp))[0]
  const shown = inPeriod.filter((m) => show === 'all' || m.type === show)

  function save(m: Omit<Measurement, 'id'> & { id?: string }) {
    const full = { ...m, id: m.id ?? crypto.randomUUID() } as Measurement
    setItems((p) => (m.id ? p.map((x) => (x.id === m.id ? full : x)) : [...p, full]))
    persist(putMeasurement(full))
    setEditing(null)
  }

  return (
    <div className="app">
      <nav className="nav">
        <div className="nav-links">
          <a href="#inicio">Início</a>
          <a href="#resumo">Resumo</a>
          <a href="#graficos">Gráficos</a>
        </div>
        <div className="brand">
          <Logo />
          <span className="brand-name">Minha<b>Saúde</b></span>
        </div>
        <div className="nav-actions">
          <button className="ghost" onClick={() => setTheme(nextTheme[theme])} aria-label={`Tema: ${themeLabel[theme]}. Alternar`}>{themeLabel[theme]}</button>
          <button className="ghost" onClick={() => supabase.auth.signOut()} title={email}>Sair</button>
          <button className={`ghost ${settingsOpen ? 'on' : ''}`} aria-expanded={settingsOpen} aria-controls="settings-panel" onClick={() => setSettingsOpen(!settingsOpen)}>
            ⚙️ Metas e faixas
          </button>
        </div>
      </nav>

      <section className="hero" id="inicio">
        <div className="hero-text">
          <h1>Maximize o controle da sua <span>saúde</span></h1>
          <p>Acompanhe glicemia e peso na linha do tempo, defina metas e veja sua evolução. Seus dados ficam salvos na sua conta.</p>
          <div className="row wrap">
            <a className="btn-pink" href="#registrar">Registrar medição</a>
            <a className="btn-soft" href="#resumo">Ver resumo</a>
          </div>
        </div>
        <div className="hero-visual" aria-hidden="true">
          <div className="phone">
            <div className="phone-head">Olá 👋<strong>Sua saúde hoje</strong></div>
            <div className="phone-card">
              <small>Glicemia média</small>
              <strong>{gSum ? `${gSum.avg.toFixed(0)} mg/dL` : '—'}</strong>
              <div className="bar"><i style={{ width: `${inRange ?? 0}%` }} /></div>
              <small>{inRange != null ? `${inRange.toFixed(0)}% na faixa` : 'Sem dados'}</small>
            </div>
            {progress.slice(0, 3).map((g) => (
              <div key={g.label} className="phone-row"><span>{g.label}</span><b>{g.done ? '✅' : `${Math.round(g.pct)}%`}</b></div>
            ))}
          </div>
          <div className="float f1">🩸 Glicemia<strong>{gSum ? `${gSum.min}–${gSum.max}` : '—'}</strong></div>
          <div className="float f2">⚖️ Peso atual<strong>{lastW ? `${lastW.value} kg` : '—'}</strong></div>
        </div>
      </section>

      <section className="band" aria-label="Destaques">
        <div><span className="band-ico">🔒</span><strong>Privado por conta</strong><p>Só você acessa seus registros.</p></div>
        <div><span className="band-ico">🎯</span><strong>Metas pessoais</strong><p>Faixas-alvo e progresso para manter a motivação.</p></div>
        <div><span className="band-ico">💾</span><strong>Backup em JSON</strong><p>Exporte e importe quando quiser.</p></div>
      </section>

      <SettingsPanel goals={goals} settings={settings} onGoals={setGoals} onSettings={setSettings} open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <div className="notice" role="note">
        🔒 Seus dados ficam salvos na sua conta ({email}) e só você os acessa. Este app é para acompanhamento pessoal e não substitui orientação médica.
      </div>
      {msg && (
        <div className={`notice ${msg.kind}`} role={msg.kind === 'err' ? 'alert' : 'status'}>
          {msg.text} <button className="link" onClick={() => setMsg(null)}>Fechar</button>
        </div>
      )}

      <div className="layout">
        <aside id="registrar">
          <EntryForm key={editing?.id ?? 'new'} editing={editing} onSave={save} onCancel={() => setEditing(null)} />
          <div className="card backup">
            <h2>Backup</h2>
            <div className="row">
              <button onClick={exportBackup} disabled={!items.length}>Exportar JSON</button>
              <button onClick={() => fileRef.current?.click()}>Importar JSON</button>
            </div>
            <button onClick={importLegacy} style={{ marginTop: 8 }}>Enviar dados locais antigos</button>
            <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) importBackup(f); e.target.value = '' }} />
          </div>
          <button className="sample" onClick={() => { const s = sampleData(); setItems((p) => [...p, ...s]); persist(putMeasurements(s)) }}>Carregar dados de exemplo</button>
          {items.length > 0 && <button className="sample" onClick={() => { if (confirm('Apagar TODOS os registros? Isso não pode ser desfeito.')) { setItems([]); persist(clearMeasurements()) } }}>Limpar tudo</button>}
        </aside>

        <main>
          <section className="card" id="resumo">
            <div className="between wrap">
              <h2>Resumo</h2>
              <div className="chips">
                {PERIODS.map(([p, l]) => (
                  <button key={p} className={period === p ? 'on' : ''} onClick={() => setPeriod(p)}>{l}</button>
                ))}
              </div>
            </div>
            <div className="stats">
              <Stat label="Glicemia média" value={gSum ? `${gSum.avg.toFixed(0)} mg/dL` : '—'} />
              <Stat label="Mín / máx" value={gSum ? `${gSum.min} / ${gSum.max}` : '—'} />
              <Stat label="Na faixa" value={inRange != null ? `${inRange.toFixed(0)}%` : '—'} />
              <Stat label="Peso atual" value={lastW ? `${lastW.value} kg` : '—'} />
              <Stat label="Variação de peso" value={wChange != null ? `${wChange > 0 ? '+' : ''}${wChange.toFixed(1)} kg` : '—'} />
            </div>
          </section>

          <section className="card">
            <div className="between wrap">
              <h2>Suas metas</h2>
              <div className="chips" role="group" aria-label="Mostrar">
                {([['all', 'Tudo'], ['glucose', '🩸 Glicemia'], ['weight', '⚖️ Peso']] as const).map(([k, l]) => (
                  <button key={k} className={show === k ? 'on' : ''} aria-pressed={show === k} onClick={() => setShow(k)}>{l}</button>
                ))}
              </div>
            </div>
            <GoalCards progress={progress} />
          </section>

          {show !== 'weight' && (
            <section className="card" id="graficos"><h2>Glicemia</h2><GlucoseChart data={glucose} s={settings} /></section>
          )}
          {show !== 'glucose' && (
            <section className="card"><h2>Peso</h2><WeightChart data={weight} goals={goals} /></section>
          )}

          <section className="card">
            <h2>Linha do tempo</h2>
            <Timeline items={shown} s={settings} onEdit={setEditing} onDelete={(id) => { setItems((p) => p.filter((x) => x.id !== id)); persist(deleteMeasurement(id)) }} />
          </section>
        </main>
      </div>

      <section className="cta">
        <div>
          <h2>Pronto para cuidar da sua <span>saúde</span>?</h2>
          <p>Registre sua próxima medição em segundos e acompanhe cada meta.</p>
          <a className="btn-pink" href="#registrar">Começar agora</a>
        </div>
      </section>
      <footer className="foot">MinhaSaúde · acompanhamento pessoal, não substitui orientação médica.</footer>
    </div>
  )
}

function Logo() {
  return (
    <svg className="logo" viewBox="0 0 48 48" width="36" height="36" role="img" aria-label="Logo MinhaSaúde">
      <rect width="48" height="48" rx="14" fill="#6a57e6" />
      <path d="M24 38 C10 28 8 18 14 13.5 C18 10.5 22.5 12 24 16 C25.5 12 30 10.5 34 13.5 C40 18 38 28 24 38Z" fill="#fff" />
      <path d="M9 24h8l3-6 4 11 3-8 2 3h10" fill="none" stroke="#b13fa3" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return <div className="stat"><div className="muted small">{label}</div><div className="big">{value}</div></div>
}
