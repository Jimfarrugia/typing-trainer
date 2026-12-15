import { useEffect, useState } from 'react'
import { PART_NAMES, TRACK_LEVELS, practiceLevel, type Track } from '../data/levels'
import { describe } from '../data/keymap'
import { levelText } from '../lib/generate'
import { isTyping, type Result } from '../lib/engine'
import { record, type Data, type Settings } from '../lib/store'
import { TypingTest } from '../components/TypingTest'
import { Results } from '../components/Results'
import { Keyboard } from '../components/Keyboard'
import { TrackToggle } from '../components/TrackToggle'

interface Props {
  track: Track
  setTrack: (t: Track) => void
  picks: string[]
  setPicks: (f: (p: string[]) => string[]) => void
  settings: Settings
  setData: (f: (d: Data) => Data) => void
}

export function Practice({ track, setTrack, picks, setPicks, settings, setData }: Props) {
  // Everything the track's levels teach, in teaching order.
  const pickable = TRACK_LEVELS[track].flatMap((l) => l.newKeys)
  const picked = pickable.filter((c) => picks.includes(c))
  const level = practiceLevel(track, picked)
  const mode = track === 'text' ? 'text' : 'training'

  const [partIdx, setPartIdx] = useState<number | null>(null) // null: picking keys
  const [text, setText] = useState('')
  const [seed, setSeed] = useState(0)
  const [result, setResult] = useState<Result | null>(null)

  const toggle = (ch: string) => setPicks((p) => (p.includes(ch) ? p.filter((c) => c !== ch) : [...p, ch]))
  const go = (i: number) => {
    setPartIdx(i)
    setText(levelText(level, level.parts[i]))
    setResult(null)
    setSeed((s) => s + 1)
  }

  // While picking, typing a character toggles it and Enter starts.
  useEffect(() => {
    if (partIdx !== null) return
    const onKey = (e: KeyboardEvent) => {
      if (isTyping(e.target) || e.ctrlKey || e.metaKey || e.altKey) return
      if (e.key === 'Enter' && picked.length) {
        e.preventDefault()
        go(0)
      } else if (pickable.includes(e.key)) {
        e.preventDefault()
        toggle(e.key)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  if (partIdx === null) {
    return (
      <>
        <div className="config-bar">
          <TrackToggle track={track} setTrack={setTrack} />
          <div className="group">
            <button className="text-btn" disabled={!picked.length} onClick={() => setPicks(() => [])}>
              clear
            </button>
          </div>
        </div>
        <p className="muted">
          Click keys to practise, or type them. {track === 'text' && 'Shift-click for capitals and shifted marks. '}
          <kbd>enter</kbd> starts.
        </p>
        <Keyboard layer={track === 'text' ? 'base' : 'sym'} picked={new Set(picked)} onPick={toggle} />
        <div className="lesson-info">
          {picked.map((k) => (
            <button key={k} className="chip new" onClick={() => toggle(k)} title="remove">
              <b>{k}</b> {describe(k)}
            </button>
          ))}
        </div>
        <button className="btn primary" disabled={!picked.length} onClick={() => go(0)}>
          start lesson
        </button>
      </>
    )
  }

  const part = level.parts[partIdx]
  const label = `practice ${picked.join('')} · ${PART_NAMES[part]}`

  if (result) {
    const passed = result.acc >= settings.passAccuracy
    const next = partIdx + 1 < level.parts.length ? partIdx + 1 : null
    const retry = { label: 'try again', run: () => go(partIdx) }
    return (
      <Results
        result={result}
        title={label}
        banner={
          <div className={`banner ${passed ? 'pass' : 'fail'}`}>
            {passed ? `passed · ${Math.round(result.acc)}% ≥ ${settings.passAccuracy}%` : `not yet · ${settings.passAccuracy}% accuracy needed to pass`}
          </div>
        }
        primary={passed && next !== null ? { label: 'next part', run: () => go(next) } : retry}
        secondary={passed && next !== null ? retry : undefined}
      />
    )
  }

  return (
    <>
      <div className="config-bar">
        <TrackToggle track={track} setTrack={setTrack} />
        <div className="group">
          <button className="text-btn" onClick={() => setPartIdx(null)}>
            ‹ change keys
          </button>
        </div>
        <div className="group">
          {level.parts.map((p, i) => (
            <button key={p} className={`text-btn ${i === partIdx ? 'active' : ''}`} onClick={() => go(i)}>
              {PART_NAMES[p]}
            </button>
          ))}
        </div>
      </div>
      <div className="lesson-info">
        <span className="lesson-title">practice</span>
        <span className="chip new">
          <b>{picked.join(' ')}</b>
        </span>
      </div>
      <TypingTest
        key={`${partIdx}-${seed}`}
        text={text}
        mode={mode}
        settings={settings}
        code={part === 'code'}
        lines={part === 'code' ? 7 : 3}
        onComplete={(r) => {
          setData((d) => record(d, mode, label, r))
          setResult(r)
        }}
        onRestart={() => go(partIdx)}
        below={(next) => settings.showKeyboard[mode] && <Keyboard next={settings.keyHints ? next : undefined} />}
      />
    </>
  )
}
