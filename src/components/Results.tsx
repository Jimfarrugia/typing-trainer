import { useEffect, type ReactNode } from 'react'
import type { Result } from '../lib/engine'
import { describe, show } from '../data/keymap'
import { LineChart } from './LineChart'

interface Action {
  label: string
  run: () => void
}

interface Props {
  result: Result
  title: string
  primary: Action // Enter
  secondary?: Action // Tab
  banner?: ReactNode
}

export function Results({ result: r, title, primary, secondary, banner }: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest?.('input, textarea, select, dialog, .modal')) return
      if (e.key === 'Enter') {
        e.preventDefault()
        primary.run()
      } else if (e.key === 'Tab' && secondary) {
        e.preventDefault()
        secondary.run()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [primary, secondary])

  const missed = new Map<string, Map<string, number>>()
  for (const k of r.strokes) {
    if (k.ok) continue
    const m = missed.get(k.expected) ?? new Map<string, number>()
    m.set(k.typed, (m.get(k.typed) ?? 0) + 1)
    missed.set(k.expected, m)
  }
  const missedList = [...missed].sort((a, b) => sum(b[1]) - sum(a[1]))
  const secs = r.ms / 1000

  return (
    <div className="results">
      {banner}
      <div className="results-top">
        <div className="big-stats">
          <div>
            <div className="label">wpm</div>
            <div className="big">{Math.round(r.wpm)}</div>
          </div>
          <div>
            <div className="label">acc</div>
            <div className="big">{Math.round(r.acc)}%</div>
          </div>
        </div>
        <LineChart
          series={[
            { label: 'wpm', values: r.perSecond.map((p) => p.wpm), color: 'var(--main)' },
            { label: 'raw', values: r.perSecond.map((p) => p.raw), color: 'var(--sub)', dashed: true },
          ]}
          unit="wpm"
          xLabel={(i) => `${i + 1}s`}
          markers={r.perSecond.flatMap((p, i) => (p.errors ? [{ i, label: `${p.errors} error${p.errors > 1 ? 's' : ''}` }] : []))}
          height={180}
        />
      </div>
      <div className="small-stats">
        <Stat label="test" value={title} />
        <Stat label="raw" value={Math.round(r.raw)} />
        <Stat label="cpm" value={Math.round(r.wpm * 5)} />
        <Stat label="keystrokes" value={`${r.strokes.length - r.errors}/${r.errors}`} hint="correct/wrong" />
        <Stat label="time" value={`${secs < 60 ? Math.round(secs) + 's' : `${Math.floor(secs / 60)}m ${Math.round(secs % 60)}s`}`} />
      </div>
      <TypedText text={r.text} strokes={r.strokes} />
      {missedList.length > 0 && (
        <div className="missed">
          <div className="label">missed keys</div>
          <div className="chips">
            {missedList.map(([ch, typed]) => (
              <span className="chip" key={ch} title={describe(ch)}>
                <b>{show(ch)}</b> ×{sum(typed)}
                <span className="muted"> typed {[...typed.keys()].map(show).join(' ')}</span>
              </span>
            ))}
          </div>
        </div>
      )}
      <div className="result-actions">
        <button className="btn primary" onClick={primary.run}>
          {primary.label} <kbd>enter</kbd>
        </button>
        {secondary && (
          <button className="btn" onClick={secondary.run}>
            {secondary.label} <kbd>tab</kbd>
          </button>
        )}
      </div>
    </div>
  )
}

/** The exercise text with every position that got a wrong keystroke (even if fixed later) in red. */
function TypedText({ text, strokes }: { text: string; strokes: Result['strokes'] }) {
  const wrong = new Map<number, string[]>()
  for (const k of strokes) if (!k.ok) wrong.set(k.pos, [...(wrong.get(k.pos) ?? []), k.typed])
  return (
    <div className="result-text" aria-label="exercise text, mistyped characters in red">
      {[...text].map((ch, i) => {
        const typed = wrong.get(i)
        if (!typed) return ch === '\n' ? '\n' : <span key={i}>{ch}</span>
        const title = `${show(ch)}: typed ${typed.map(show).join(' ')}`
        if (ch === '\n')
          return (
            <span key={i}>
              <span className="miss" title={title}>
                ↵
              </span>
              {'\n'}
            </span>
          )
        return (
          <span key={i} className={`miss${ch === ' ' ? ' sp' : ''}`} title={title}>
            {ch}
          </span>
        )
      })}
    </div>
  )
}

const sum = (m: Map<string, number>) => [...m.values()].reduce((a, b) => a + b, 0)

function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <div className="stat" title={hint}>
      <div className="label">{label}</div>
      <div className="value">{value}</div>
    </div>
  )
}
