import { useState } from 'react'
import { BASH_SNIPPETS, REACT_SNIPPETS } from '../data/snippets'
import { record, type Data, type Settings } from '../lib/store'
import type { Result } from '../lib/engine'
import { TypingTest } from '../components/TypingTest'
import { Results } from '../components/Results'
import { Keyboard } from '../components/Keyboard'

interface Props {
  kind: 'react' | 'bash'
  settings: Settings
  setData: (f: (d: Data) => Data) => void
}

export function Snippets({ kind, settings, setData }: Props) {
  const list = kind === 'react' ? REACT_SNIPPETS : BASH_SNIPPETS
  const [idx, setIdx] = useState(() => Math.floor(Math.random() * list.length))
  const [seed, setSeed] = useState(0)
  const [result, setResult] = useState<Result | null>(null)
  const snippet = list[idx % list.length]

  const goto = (i: number) => {
    setIdx((i + list.length) % list.length)
    setResult(null)
    setSeed((s) => s + 1)
  }
  const randomNext = () => goto(idx + 1 + Math.floor(Math.random() * (list.length - 1)))

  if (result)
    return (
      <Results
        result={result}
        title={`${kind} · ${snippet.title}`}
        primary={{ label: 'next snippet', run: randomNext }}
        secondary={{ label: 'retry', run: () => goto(idx) }}
      />
    )

  const lineCount = snippet.code.split('\n').length
  return (
    <>
      <div className="config-bar">
        <div className="group">
          <button className="text-btn" onClick={() => goto(idx - 1)} title="previous snippet">
            ‹
          </button>
          <select className="snippet-select" value={idx % list.length} onChange={(e) => {
              goto(Number(e.target.value))
              e.target.blur() // a focused select would swallow the typing (and its type-ahead could switch snippets)
            }}
          >
            {list.map((s, i) => (
              <option key={s.title} value={i}>
                {s.title}
              </option>
            ))}
          </select>
          <button className="text-btn" onClick={() => goto(idx + 1)} title="next snippet">
            ›
          </button>
        </div>
        <div className="group">
          <button className="text-btn" onClick={randomNext}>
            random
          </button>
        </div>
      </div>
      <TypingTest
        key={`${kind}-${idx}-${seed}`}
        text={snippet.code}
        mode={kind}
        settings={settings}
        code
        lines={Math.min(lineCount, 12)}
        onComplete={(r) => {
          setData((d) => record(d, kind, `${kind} · ${snippet.title}`, r))
          setResult(r)
        }}
        onRestart={() => goto(idx)}
        below={(next) => settings.showKeyboard[kind] && <Keyboard next={settings.keyHints ? next : undefined} />}
      />
    </>
  )
}
