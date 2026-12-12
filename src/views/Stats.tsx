import { useMemo, useRef, useState, type ReactNode } from 'react'
import { ALL_TRACKED, TEXT_TRACKED, TRACKED, describe, show } from '../data/keymap'
import { LEVELS, TEXT_LEVELS } from '../data/levels'
import { MODES, MODE_LABEL, exportAll, heatColor, importAll, levelDone, parseBackup, summarizeChar, weakness, type Data, type Mode, type Settings } from '../lib/store'
import { LineChart } from '../components/LineChart'
import { Keyboard } from '../components/Keyboard'

interface Props {
  settings: Settings
  data: Data
}

const FILTERS: (Mode | 'all')[] = ['all', ...MODES]
const RANGES = [
  ['last 25', 25],
  ['last 100', 100],
  ['all', Infinity],
] as const

export function Stats({ settings, data }: Props) {
  const [mode, setMode] = useState<Mode | 'all'>('all')
  const [range, setRange] = useState<number>(100)
  const fileRef = useRef<HTMLInputElement>(null)

  const sessions = useMemo(() => {
    const s = data.sessions.filter((x) => mode === 'all' || x.mode === mode)
    return s.slice(-range)
  }, [data.sessions, mode, range])

  // The key table follows the filter: symbol keys for the symbols track, prose keys for the text track.
  const keys = mode === 'training' || mode === 'hone' ? TRACKED : mode === 'text' || mode === 'text-hone' ? TEXT_TRACKED : ALL_TRACKED
  const summaries = useMemo(() => keys.map((c) => ({ c, ...summarizeChar(data.chars[c]) })), [keys, data.chars])
  const heat = Object.fromEntries(summaries.map((s) => [s.c, s.acc]))
  // Measured keys first (weakest at the top), then keys with no presses yet.
  const byWeakness = [...summaries].sort(
    (a, b) => Number(a.n === 0) - Number(b.n === 0) || weakness(b, settings.targetWpm) - weakness(a, settings.targetWpm),
  )

  const avg = (f: (s: (typeof sessions)[number]) => number, list = sessions.slice(-10)) =>
    list.length ? list.reduce((a, s) => a + f(s), 0) / list.length : 0
  const totalMs = sessions.reduce((a, s) => a + s.ms, 0)
  const best = sessions.reduce((a, s) => Math.max(a, s.wpm), 0)
  const passed = (levels: typeof LEVELS) => `${levels.filter((l) => levelDone(data, l, settings.passAccuracy)).length}/${levels.length}`
  const date = (i: number) => (sessions[i] ? new Date(sessions[i].t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '')
  const tipLabel = (i: number) => (sessions[i] ? `${date(i)} · ${sessions[i].label}` : '')

  const importData = async (file: File) => {
    try {
      const backup = parseBackup(await file.text())
      const tests = backup.stats ? ` (${(backup.stats as Data).sessions.length} tests)` : ''
      if (confirm(`Replace your ${Object.keys(backup).join(', ')} with ${file.name}${tests}?`)) importAll(backup)
    } catch (e) {
      alert(`Import failed: ${(e as Error).message}`)
    }
  }

  return (
    <div className="stats">
      <div className="config-bar">
        <div className="group">
          {FILTERS.map((m) => (
            <button key={m} className={`text-btn ${mode === m ? 'active' : ''}`} onClick={() => setMode(m)}>
              {m === 'all' ? m : MODE_LABEL[m]}
            </button>
          ))}
        </div>
        <div className="group">
          {RANGES.map(([name, n]) => (
            <button key={name} className={`text-btn ${range === n ? 'active' : ''}`} onClick={() => setRange(n)}>
              {name}
            </button>
          ))}
        </div>
      </div>

      <div className="tiles">
        <Tile label="tests" value={sessions.length} />
        <Tile label="time typing" value={fmtTime(totalMs)} />
        <Tile label="wpm (last 10)" value={Math.round(avg((s) => s.wpm))} />
        <Tile label="acc (last 10)" value={`${Math.round(avg((s) => s.acc))}%`} />
        <Tile label="best wpm" value={Math.round(best)} />
        <Tile label="symbol levels" value={passed(LEVELS)} />
        <Tile label="text levels" value={passed(TEXT_LEVELS)} />
      </div>

      <section>
        <h3>speed</h3>
        <LineChart
          series={[{ label: 'wpm', values: sessions.map((s) => s.wpm), color: 'var(--main)' }]}
          unit="wpm"
          xLabel={tipLabel}
        />
      </section>
      <section>
        <h3>accuracy</h3>
        <LineChart
          series={[{ label: 'accuracy', values: sessions.map((s) => s.acc), color: 'var(--blue)' }]}
          unit="%"
          xLabel={tipLabel}
          yMin={Math.max(0, Math.floor(Math.min(100, ...sessions.map((s) => s.acc)) / 10) * 10 - 10)}
          yMax={100}
        />
      </section>

      <section>
        <h3>key accuracy (last 100 presses per key)</h3>
        <div className="heat-legend">
          {[
            ['≥97%', 0.99],
            ['≥93%', 0.95],
            ['≥88%', 0.9],
            ['≥80%', 0.85],
            ['<80%', 0.5],
          ].map(([l, v]) => (
            <span key={l}>
              <i style={{ background: heatColor(v as number) }} />
              {l}
            </span>
          ))}
          <span>
            <i className="nodata" />
            no data
          </span>
        </div>
        <div className="kb-pair">
          <Keyboard layer="sym" heat={heat} />
          <Keyboard layer="base" heat={heat} />
        </div>
      </section>

      <section>
        <h3>keys, weakest first</h3>
        <table className="char-table">
          <thead>
            <tr>
              <th>key</th>
              <th>how</th>
              <th>recent acc</th>
              <th>all-time acc</th>
              <th>avg time</th>
              <th>presses</th>
              <th>often typed instead</th>
            </tr>
          </thead>
          <tbody>
            {byWeakness.map((s) => (
              <tr key={s.c}>
                <td>
                  <span className="strip-key" style={{ background: heatColor(s.acc) }}>
                    {s.c}
                  </span>
                </td>
                <td className="muted">{describe(s.c)}</td>
                <td>{s.acc === null ? '–' : `${Math.round(s.acc * 100)}%`}</td>
                <td>{s.lifetimeAcc === null ? '–' : `${Math.round(s.lifetimeAcc * 100)}%`}</td>
                <td>{s.ms ? `${Math.round(s.ms)} ms` : '–'}</td>
                <td>{(data.chars[s.c]?.hits ?? 0) + (data.chars[s.c]?.misses ?? 0)}</td>
                <td>{s.topConfusion ? <code>{show(s.topConfusion)}</code> : '–'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="data-actions">
        <h3>data</h3>
        <p className="muted">
          Saved in this browser only. Export makes a single-file backup of stats, settings, custom text and position; import replaces them. Reset options are in settings.
        </p>
        <button className="btn" onClick={exportAll}>
          export
        </button>
        <button className="btn" onClick={() => fileRef.current?.click()}>
          import
        </button>
        <input ref={fileRef} type="file" accept="application/json" hidden onChange={(e) => {
            if (e.target.files?.[0]) importData(e.target.files[0])
            e.target.value = '' // so picking the same file again still fires
          }} />
      </section>
    </div>
  )
}

function Tile({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="tile">
      <div className="label">{label}</div>
      <div className="value">{value}</div>
    </div>
  )
}

function fmtTime(ms: number) {
  const m = Math.round(ms / 60000)
  return m < 60 ? `${m}m` : `${Math.floor(m / 60)}h ${m % 60}m`
}
