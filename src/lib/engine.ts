// Pure typing-test state. Char-level alignment: typed[i] is compared with target[i].

export interface Entry {
  ch: string
  ok: boolean
  auto?: boolean // indentation filled in after Enter
}

export interface Stroke {
  t: number
  pos: number // index in the target text
  expected: string
  typed: string
  ok: boolean
}

export interface TestState {
  target: string
  entries: Entry[]
  strokes: Stroke[]
  done: boolean
}

/** True when a key event belongs to a form field or dialog, not the test. */
export const isTyping = (t: EventTarget | null) => !!(t as HTMLElement | null)?.closest?.('input, textarea, select, dialog, .modal')

export const newTest =(target: string): TestState => ({ target, entries: [], strokes: [], done: false })

const isIndent = (c: string | undefined) => c === ' ' || c === '\t'

export function typeChar(s: TestState, ch: string, t: number, stopOnError = false): TestState {
  if (s.done) return s
  const pos = s.entries.length
  const expected = s.target[pos]
  const ok = ch === expected
  const strokes = [...s.strokes, { t, pos, expected, typed: ch, ok }]
  if (!ok && stopOnError) return { ...s, strokes }
  const entries = [...s.entries, { ch, ok }]
  if (expected === '\n') {
    while (isIndent(s.target[entries.length])) entries.push({ ch: s.target[entries.length], ok: true, auto: true })
  }
  return { ...s, entries, strokes, done: entries.length >= s.target.length }
}

export function backspace(s: TestState, word = false): TestState {
  if (s.done || s.entries.length === 0) return s
  const entries = [...s.entries]
  const popAuto = () => {
    while (entries.at(-1)?.auto) entries.pop()
  }
  popAuto()
  entries.pop()
  if (word) {
    // Ctrl+Backspace: back to the start of the current word.
    while (entries.length && !/\s/.test(s.target[entries.length - 1])) entries.pop()
  }
  return { ...s, entries }
}

export interface Result {
  text: string
  ms: number
  wpm: number
  raw: number
  acc: number // keystroke accuracy, 0..100
  correct: number
  errors: number
  strokes: Stroke[]
  perSecond: { wpm: number; raw: number; errors: number }[]
}

/** A pause between keystrokes longer than this counts as only this long. */
export const IDLE_MS = 3000

/** Time of each stroke since the first, with every idle gap shortened to IDLE_MS. */
export function activeTimes(strokes: { t: number }[]): number[] {
  const out: number[] = []
  strokes.forEach((k, i) => out.push(i ? out[i - 1] + Math.min(k.t - strokes[i - 1].t, IDLE_MS) : 0))
  return out
}

export function summarize(s: TestState): Result {
  const { strokes } = s
  const at = activeTimes(strokes)
  const ms = at.at(-1) ?? 0
  const min = Math.max(ms, 1) / 60000
  const correct = s.entries.filter((e) => e.ok && !e.auto).length
  const errors = strokes.filter((k) => !k.ok).length
  const perSecond: Result['perSecond'] = []
  const secs = Math.ceil(ms / 1000)
  let okSoFar = 0
  let i = 0
  for (let sec = 1; sec <= secs; sec++) {
    let raw = 0
    let errs = 0
    while (i < strokes.length && at[i] <= sec * 1000) {
      raw++
      if (strokes[i].ok) okSoFar++
      else errs++
      i++
    }
    perSecond.push({ wpm: okSoFar / 5 / (Math.min(sec * 1000, ms) / 60000), raw: (raw * 60) / 5, errors: errs })
  }
  return {
    text: s.target,
    ms,
    wpm: correct / 5 / min,
    raw: strokes.length / 5 / min,
    acc: strokes.length ? (100 * (strokes.length - errors)) / strokes.length : 100,
    correct,
    errors,
    strokes,
    perSecond,
  }
}

/** Per-character samples: -1 = miss, 0 = hit without timing, >0 = ms taken for a hit. */
export function charSamples(strokes: Stroke[]): [string, number][] {
  return strokes.map((k, i) => {
    if (!k.ok) return [k.expected, -1]
    const gap = i > 0 ? k.t - strokes[i - 1].t : 0
    return [k.expected, gap > 0 && gap < 5000 ? gap : 0]
  })
}
