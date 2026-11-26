import { useCallback, useState } from 'react'
import { LEVELS, PART_NAMES, type Level } from '../data/levels'
import { describe } from '../data/keymap'
import { levelText } from '../lib/generate'
import { levelDone, partPassed, progressKey, record, type Data, type Settings } from '../lib/store'
import type { Result } from '../lib/engine'
import { TypingTest } from '../components/TypingTest'
import { Results } from '../components/Results'
import { Keyboard } from '../components/Keyboard'

interface Props {
  settings: Settings
  data: Data
  setData: (f: (d: Data) => Data) => void
  pos: { level: number; part: number }
  setPos: (p: { level: number; part: number }) => void
}


export function Training({ settings, data, setData, pos, setPos }: Props) {
  const level = LEVELS.find((l) => l.id === pos.level) ?? LEVELS[0]
  const partIdx = Math.min(pos.part, level.parts.length - 1)
  const part = level.parts[partIdx]
  const target = settings.passAccuracy
  const unlocked = (l: Level) => settings.unlockAll || l.id === 1 || levelDone(data, LEVELS[l.id - 2], target)

  const [seed, setSeed] = useState(0)
  const [text, setText] = useState(() => levelText(level, part))
  const [result, setResult] = useState<Result | null>(null)
  const [showLevels, setShowLevels] = useState(false)

  const go = useCallback(
    (level: number, part: number) => {
      setPos({ level, part })
      const l = LEVELS[level - 1]
      setText(levelText(l, l.parts[part]))
      setResult(null)
      setSeed((s) => s + 1)
    },
    [setPos],
  )

  const onComplete = (r: Result) => {
    const key = progressKey(level.id, partIdx)
    setData((d) => {
      const next = record(d, 'training', `level ${level.id} · ${PART_NAMES[part]}`, r)
      return { ...next, progress: { ...next.progress, [key]: Math.max(next.progress[key] ?? 0, r.acc) } }
    })
    setResult(r)
  }

  const nextPos = partIdx + 1 < level.parts.length ? { level: level.id, part: partIdx + 1 } : level.id < LEVELS.length ? { level: level.id + 1, part: 0 } : null

  if (result) {
    const passed = result.acc >= target
    const retry = { label: 'try again', run: () => go(level.id, partIdx) }
    return (
      <Results
        result={result}
        title={`level ${level.id} · ${PART_NAMES[part]}`}
        banner={
          <div className={`banner ${passed ? 'pass' : 'fail'}`}>
            {passed ? `passed · ${Math.round(result.acc)}% ≥ ${target}%` : `not yet · ${target}% accuracy needed to pass`}
          </div>
        }
        primary={passed && nextPos ? { label: nextPos.part === 0 ? 'next level' : 'next part', run: () => go(nextPos.level, nextPos.part) } : retry}
        secondary={passed && nextPos ? retry : undefined}
      />
    )
  }

  const known = level.keys.filter((k) => !level.newKeys.includes(k))

  return (
    <>
      <div className="config-bar">
        <div className="group">
          <button className="text-btn" disabled={level.id === 1} onClick={() => go(level.id - 1, 0)} title="previous level">
            ‹
          </button>
          <button className="text-btn active" onClick={() => setShowLevels(true)}>
            level {level.id}/{LEVELS.length}
          </button>
          <button
            className="text-btn"
            disabled={level.id === LEVELS.length || !unlocked(LEVELS[level.id])}
            onClick={() => go(level.id + 1, 0)}
            title="next level"
          >
            ›
          </button>
        </div>
        <div className="group">
          {level.parts.map((p, i) => (
            <button key={p} className={`text-btn ${i === partIdx ? 'active' : ''}`} onClick={() => go(level.id, i)}>
              {partPassed(data, level.id, i, target) ? '✓ ' : ''}
              {PART_NAMES[p]}
            </button>
          ))}
        </div>
      </div>

      {!unlocked(level) ? (
        <div className="locked">
          Level {level.id} is locked. Pass every part of level {level.id - 1} with {target}% accuracy to unlock it.
        </div>
      ) : (
        <>
          <div className="lesson-info">
            <span className="lesson-title">{level.title}</span>
            {level.newKeys.map((k) => (
              <span key={k} className="chip new">
                <b>{k}</b> {describe(k)}
              </span>
            ))}
            {level.newKeys.length > 0 && known.length > 0 && <span className="muted">+ {known.join(' ')}</span>}
            {level.newKeys.length === 0 && <span className="muted">{level.keys.join(' ')}</span>}
          </div>
          <TypingTest
            key={`${level.id}-${partIdx}-${seed}`}
            text={text}
            mode="training"
            settings={settings}
            code={part === 'code'}
            lines={part === 'code' ? 7 : 3}
            onComplete={onComplete}
            onRestart={() => go(level.id, partIdx)}
            below={(next) => settings.showKeyboard.training && <Keyboard next={settings.keyHints ? next : undefined} />}
          />
        </>
      )}

      {showLevels && (
        <div className="modal-backdrop" onClick={() => setShowLevels(false)}>
          <div className="modal levels" onClick={(e) => e.stopPropagation()}>
            <h2>levels</h2>
            <div className="level-grid">
              {LEVELS.map((l) => {
                const open = unlocked(l)
                const done = levelDone(data, l, target)
                return (
                  <button
                    key={l.id}
                    className={`level-card ${done ? 'done' : ''} ${l.id === level.id ? 'current' : ''}`}
                    disabled={!open}
                    onClick={() => {
                      go(l.id, 0)
                      setShowLevels(false)
                    }}
                  >
                    <span className="lvl-num">{done ? '✓' : l.id}</span>
                    <span className="lvl-keys">{l.newKeys.length ? l.newKeys.join(' ') : '★'}</span>
                    <span className="lvl-title">{l.title}</span>
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
