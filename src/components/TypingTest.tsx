import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { IDLE_MS, activeTimes, backspace, newTest, summarize, typeChar, type Result } from '../lib/engine'
import type { Mode, Settings } from '../lib/store'

interface Props {
  text: string
  mode: Mode
  settings: Settings
  onComplete: (r: Result) => void
  onRestart: () => void
  lines?: number // visible lines
  code?: boolean
  below?: (next: string | undefined) => ReactNode
  header?: ReactNode
}

const isTyping = (t: EventTarget | null) => (t as HTMLElement | null)?.closest?.('input, textarea, select, dialog, .modal')

export function TypingTest({ text, mode, settings, onComplete, onRestart, lines = 3, code = false, below, header }: Props) {
  const [s, setS] = useState(() => newTest(text))
  const inner = useRef<HTMLDivElement>(null)
  const [caret, setCaret] = useState({ x: 0, y: 0, h: 0, scroll: 0 })
  const completeRef = useRef(onComplete)
  const restartRef = useRef(onRestart)
  useLayoutEffect(() => {
    completeRef.current = onComplete
    restartRef.current = onRestart
  })

  const stopOnError = settings.stopOnError[mode]
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isTyping(e.target)) return
      if (e.key === 'Tab') {
        e.preventDefault()
        restartRef.current()
        return
      }
      if (e.key === 'Backspace' && !e.metaKey && !e.altKey) {
        e.preventDefault()
        setS((p) => backspace(p, e.ctrlKey))
        return
      }
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return
      const ch = e.key === 'Enter' ? '\n' : e.key.length === 1 ? e.key : null
      if (ch === null) return // Esc (layer key tap), Shift, arrows...
      e.preventDefault() // also stops Firefox quick-find on ' and /
      ;(document.activeElement as HTMLElement | null)?.blur?.()
      const t = performance.now()
      setS((p) => typeChar(p, ch, t, stopOnError))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [stopOnError])

  useEffect(() => {
    if (s.done) completeRef.current(summarize(s))
  }, [s])

  const pos = s.entries.length

  // Re-render twice a second mid-test so live WPM and the paused label update without keystrokes.
  const [now, setNow] = useState(0)
  const started = s.strokes.length > 0
  useEffect(() => {
    if (!started || s.done) return
    const id = setInterval(() => setNow(performance.now()), 500)
    return () => clearInterval(id)
  }, [started, s.done])

  useLayoutEffect(() => {
    const el = inner.current?.querySelector<HTMLElement>(`[data-i="${Math.min(pos, text.length - 1)}"]`)
    if (!el) return
    const atEnd = pos >= text.length
    const lh = el.offsetHeight
    const keepAbove = code ? Math.floor(lines / 2) : 1
    const scroll = Math.max(0, el.offsetTop - lh * keepAbove)
    setCaret({ x: el.offsetLeft + (atEnd ? el.offsetWidth : 0), y: el.offsetTop, h: lh, scroll })
  }, [pos, text, code, lines, settings.fontSize])

  const live = liveStats(s.strokes, now)
  const next = text[pos]

  return (
    <div className="test">
      <div className="live">
        {header}
        {settings.liveStats[mode] && s.strokes.length > 0 && (
          <span className="live-stats">
            <span>{Math.round((100 * pos) / text.length)}%</span>
            <span>{Math.round(live.wpm)} wpm</span>
            <span>{Math.round(live.acc)}%</span>
            {live.paused && <span className="paused">paused</span>}
          </span>
        )}
      </div>
      <div
        className={`words ${code ? 'code' : ''}`}
        style={{ fontSize: `${settings.fontSize}rem`, height: `${lines * 1.6}em` }}
      >
        <div ref={inner} className="words-inner" style={{ transform: `translateY(${-caret.scroll}px)` }}>
          {[...text].map((ch, i) => {
            const e = s.entries[i]
            const cls = !e ? 'todo' : e.auto || e.ok ? 'ok' : 'bad'
            if (ch === '\n')
              return (
                <span key={i}>
                  <span data-i={i} className={`${cls} nl`}>↵</span>
                  {'\n'}
                </span>
              )
            return (
              <span key={i} data-i={i} className={`${cls}${ch === ' ' ? ' sp' : ''}`}>
                {ch}
              </span>
            )
          })}
          <div
            className={`caret ${s.strokes.length ? '' : 'blink'}`}
            style={{ transform: `translate(${caret.x}px, ${caret.y}px)`, height: caret.h }}
          />
        </div>
      </div>
      <div className="test-actions">
        <button className="icon-btn" title="new text (tab)" onClick={onRestart}>
          ↻
        </button>
      </div>
      {below?.(next)}
    </div>
  )
}

function liveStats(strokes: { t: number; ok: boolean }[], now: number) {
  const idle = strokes.length ? now - strokes.at(-1)!.t : 0
  const paused = idle > IDLE_MS
  if (strokes.length < 2) return { wpm: 0, acc: 100, paused }
  const ms = activeTimes(strokes).at(-1)! + Math.min(Math.max(idle, 0), IDLE_MS)
  const ok = strokes.filter((k) => k.ok).length
  return { wpm: ok / 5 / (ms / 60000), acc: (100 * ok) / strokes.length, paused }
}
