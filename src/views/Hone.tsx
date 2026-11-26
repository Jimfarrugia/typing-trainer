import { useMemo, useState } from 'react'
import { TRACKED, describe } from '../data/keymap'
import { honeText } from '../lib/generate'
import { heatColor, record, summarizeChar, weakness, type Data, type Settings } from '../lib/store'
import type { Result } from '../lib/engine'
import { TypingTest } from '../components/TypingTest'
import { Results } from '../components/Results'
import { Keyboard } from '../components/Keyboard'

interface Props {
  settings: Settings
  setSettings: (f: (s: Settings) => Settings) => void
  data: Data
  setData: (f: (d: Data) => Data) => void
}

const LENGTHS = [
  ['short', 100],
  ['medium', 200],
  ['long', 400],
] as const

export function Hone({ settings, setSettings, data, setData }: Props) {
  const summaries = useMemo(() => Object.fromEntries(TRACKED.map((c) => [c, summarizeChar(data.chars[c])])), [data.chars])
  const heat = useMemo(() => Object.fromEntries(TRACKED.map((c) => [c, summaries[c].acc])), [summaries])

  const makeLesson = (length = settings.honeLength) => {
    const score = (c: string) => weakness(summaries[c], settings.targetWpm)
    const focus = [...TRACKED].sort((a, b) => score(b) - score(a))[0]
    return { focus, text: honeText(TRACKED, (c) => 0.3 + score(c), focus, length) }
  }
  const [lesson, setLesson] = useState(() => makeLesson())
  const [seed, setSeed] = useState(0)
  const [result, setResult] = useState<Result | null>(null)

  const next = (length?: number) => {
    setLesson(makeLesson(length))
    setResult(null)
    setSeed((s) => s + 1)
  }
  const repeat = () => {
    setResult(null)
    setSeed((s) => s + 1)
  }

  if (result)
    return (
      <Results
        result={result}
        title={`hone · ${lesson.focus}`}
        primary={{ label: 'next lesson', run: () => next() }}
        secondary={{ label: 'repeat', run: repeat }}
      />
    )

  const f = summaries[lesson.focus]
  return (
    <>
      <div className="config-bar">
        <div className="group">
          {LENGTHS.map(([name, n]) => (
            <button
              key={name}
              className={`text-btn ${settings.honeLength === n ? 'active' : ''}`}
              onClick={() => {
                setSettings((s) => ({ ...s, honeLength: n }))
                next(n)
              }}
            >
              {name}
            </button>
          ))}
        </div>
        <div className="group">
          <button className={`text-btn ${settings.heatmap ? 'active' : ''}`} onClick={() => setSettings((s) => ({ ...s, heatmap: !s.heatmap }))}>
            heatmap
          </button>
        </div>
      </div>

      <div className="key-strip" title="recent accuracy per key">
        {TRACKED.map((c) => (
          <span
            key={c}
            className={`strip-key ${c === lesson.focus ? 'focus' : ''}`}
            style={{ background: heatColor(summaries[c].acc) }}
            title={`${c}  ${describe(c)}  ${summaries[c].acc === null ? 'no data' : Math.round(summaries[c].acc! * 100) + '%'}`}
          >
            {c}
          </span>
        ))}
      </div>
      <div className="lesson-info">
        <span className="lesson-title">focus</span>
        <span className="chip new">
          <b>{lesson.focus}</b> {describe(lesson.focus)}
        </span>
        <span className="muted">
          {f.n < 15
            ? `calibrating · ${f.n}/15 samples`
            : `${Math.round(f.acc! * 100)}% accuracy · ${f.ms ? Math.round(f.ms) + ' ms' : '–'} · ${f.n} recent samples`}
        </span>
      </div>
      <TypingTest
        key={seed}
        text={lesson.text}
        mode="hone"
        settings={settings}
        onComplete={(r) => {
          setData((d) => record(d, 'hone', `hone · ${lesson.focus}`, r))
          setResult(r)
        }}
        onRestart={() => next()}
        below={(ch) =>
          settings.showKeyboard.hone && <Keyboard next={settings.keyHints ? ch : undefined} heat={settings.heatmap ? heat : undefined} />
        }
      />
    </>
  )
}
