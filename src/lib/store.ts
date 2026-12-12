import { useEffect, useRef, useState } from 'react'
import { ALL_TRACKED, TRACKED } from '../data/keymap'
import type { Level } from '../data/levels'
import { charSamples, type Result } from './engine'

// training and hone are the symbols track (their names predate the text track, and saved data uses them).
export type Mode = 'training' | 'hone' | 'text' | 'text-hone' | 'react' | 'bash' | 'custom'
export const MODES: Mode[] = ['training', 'hone', 'text', 'text-hone', 'react', 'bash', 'custom']
export const MODE_LABEL: Record<Mode, string> = {
  training: 'symbols',
  hone: 'symbol hone',
  text: 'text',
  'text-hone': 'text hone',
  react: 'react',
  bash: 'bash',
  custom: 'custom',
}

export type PerMode = Record<Mode, boolean>
const allModes = (v: boolean): PerMode => Object.fromEntries(MODES.map((m) => [m, v])) as PerMode
/** Settings that can differ per mode. */
export const PER_MODE = ['stopOnError', 'showKeyboard', 'liveStats'] as const

export interface Session {
  t: number
  mode: Mode
  label: string
  wpm: number
  raw: number
  acc: number
  ms: number
  chars: number
  errors: number
}

export interface CharStat {
  recent: number[] // last RECENT samples: -1 miss, 0 untimed hit, >0 ms
  hits: number
  misses: number
  confusions: Record<string, number> // what was typed instead
}

export interface Data {
  sessions: Session[]
  chars: Record<string, CharStat>
  progress: Record<string, number> // "level:part" -> best accuracy
}

export interface Settings {
  stopOnError: PerMode
  passAccuracy: number
  showKeyboard: PerMode
  keyHints: boolean
  heatmap: boolean
  honeLength: number
  honeSymbols: boolean // text Hone: include ;:'",./?
  honeNumbers: boolean // text Hone: include digits
  targetWpm: number
  fontSize: number
  liveStats: PerMode
}

export const DEFAULT_SETTINGS: Settings = {
  stopOnError: allModes(false),
  passAccuracy: 95,
  showKeyboard: allModes(true),
  keyHints: true,
  heatmap: true,
  honeLength: 200,
  honeSymbols: true,
  honeNumbers: true,
  targetWpm: 30,
  fontSize: 1.75,
  liveStats: allModes(true),
}

export const EMPTY_DATA: Data = { sessions: [], chars: {}, progress: {} }

const RECENT = 100
const MAX_SESSIONS = 5000 // shortcut: oldest sessions are dropped past this; move to IndexedDB if history matters longer

// Persistent state lives in localStorage as symtype:<key> (JSON), one entry per key.
const KEYS = ['stats', 'settings', 'ui', 'custom'] as const
const PREFIX = 'symtype:'
const cache: Record<string, unknown> = {}

/** Load every stored key before the app renders. Throws on unreadable data, so nothing gets overwritten. */
export async function hydrate() {
  for (const k of KEYS) {
    const text = localStorage.getItem(PREFIX + k)
    if (text === null) continue
    try {
      cache[k] = JSON.parse(text)
    } catch (e) {
      throw new Error(`stored ${k}: ${(e as Error).message}`)
    }
  }
  // Older settings stored these as one value for every mode.
  const settings = cache.settings as Record<string, unknown> | undefined
  for (const k of PER_MODE) {
    const v = settings?.[k]
    if (typeof v === 'boolean') settings![k] = allModes(v)
    else if (v && typeof v === 'object') settings![k] = { ...DEFAULT_SETTINGS[k], ...v }
  }
}

export function load<T>(key: string, fallback: T): T {
  const v = cache[key]
  return v && typeof v === 'object' ? { ...fallback, ...v } : fallback
}

let conflict = false // another tab wrote first: this one stops saving so it can't erase that tab's work

export function save(key: string, value: unknown) {
  cache[key] = value // so a view that remounts loads the latest value, not the one from page load
  if (conflict) return
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value))
    setSaveError(null)
  } catch (e) {
    setSaveError(`Couldn't save ${key} (${(e as Error).message}). Export your data from stats to keep it.`)
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (!e.key?.startsWith(PREFIX)) return
    conflict = true
    setSaveError('symtype was changed in another tab. Reload this page; changes made here since are not saved.')
  })
}

/** Everything stored, as one JSON backup file. */
export function exportAll() {
  const blob = new Blob([JSON.stringify(cache, null, 1)], { type: 'application/json' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `symtype-${new Date().toISOString().slice(0, 10)}.json`
  a.click()
  URL.revokeObjectURL(a.href)
}

/** Parses a backup (or an old stats-only export) into the keys to store. Throws if it isn't one. */
export function parseBackup(text: string): Partial<Record<(typeof KEYS)[number], unknown>> {
  const parsed = JSON.parse(text)
  // Old exports were { data, settings }.
  const b = parsed && typeof parsed === 'object' && 'data' in parsed && !('stats' in parsed) ? { stats: parsed.data, settings: parsed.settings } : parsed
  if (!b || typeof b !== 'object' || !KEYS.some((k) => k in b)) throw new Error('not a symtype backup')
  if ('stats' in b && !isValidData(b.stats)) throw new Error('stats are malformed')
  const out: Record<string, unknown> = {}
  for (const k of KEYS) {
    if (b[k] === undefined) continue
    if (!b[k] || typeof b[k] !== 'object') throw new Error(`${k} is malformed`)
    out[k] = b[k]
  }
  return out
}

/** Replaces stored keys with a backup's and reloads, so every view starts from it. */
export function importAll(backup: ReturnType<typeof parseBackup>) {
  for (const [k, v] of Object.entries(backup)) localStorage.setItem(PREFIX + k, JSON.stringify(v))
  location.reload()
}

let saveError: string | null = null
const listeners = new Set<() => void>()
function setSaveError(msg: string | null) {
  if (msg === saveError) return
  saveError = msg
  listeners.forEach((f) => f())
}
export const subscribeSaveError = (f: () => void) => {
  listeners.add(f)
  return () => void listeners.delete(f)
}
export const getSaveError = () => saveError

/** useState that persists to localStorage. */
export function usePersisted<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => load(key, initial))
  const loaded = useRef(value)
  useEffect(() => {
    if (value !== loaded.current) save(key, value) // skip writing back what was just loaded
  }, [key, value])
  return [value, setValue] as const
}

const symTracked = new Set(TRACKED)
const allTracked = new Set(ALL_TRACKED)
// Letters and digits are only measured while typing prose; symbol and code drills would skew them.
const PROSE_MODES = new Set<Mode>(['text', 'text-hone', 'custom'])

export function record(data: Data, mode: Mode, label: string, r: Result): Data {
  const chars = { ...data.chars }
  const tracked = PROSE_MODES.has(mode) ? allTracked : symTracked
  for (const [ch, v] of charSamples(r.strokes)) {
    if (!tracked.has(ch)) continue
    const c = chars[ch] ?? { recent: [], hits: 0, misses: 0, confusions: {} }
    chars[ch] = { ...c, recent: [...c.recent, v].slice(-RECENT), hits: c.hits + (v >= 0 ? 1 : 0), misses: c.misses + (v < 0 ? 1 : 0) }
  }
  for (const k of r.strokes) {
    if (!k.ok && chars[k.expected]) {
      const conf = { ...chars[k.expected].confusions }
      conf[k.typed] = (conf[k.typed] ?? 0) + 1
      chars[k.expected] = { ...chars[k.expected], confusions: conf }
    }
  }
  const session: Session = {
    t: Date.now(),
    mode,
    label,
    wpm: r.wpm,
    raw: r.raw,
    acc: r.acc,
    ms: r.ms,
    chars: r.strokes.length,
    errors: r.errors,
  }
  return { ...data, chars, sessions: [...data.sessions, session].slice(-MAX_SESSIONS) }
}

export interface CharSummary {
  n: number
  acc: number | null // recent accuracy 0..1
  ms: number | null // recent average ms per correct keystroke
  lifetimeAcc: number | null
  topConfusion: string | null
}

export function summarizeChar(c: CharStat | undefined): CharSummary {
  if (!c || !c.recent.length) return { n: 0, acc: null, ms: null, lifetimeAcc: null, topConfusion: null }
  const hits = c.recent.filter((v) => v >= 0)
  const timed = c.recent.filter((v) => v > 0)
  const top = Object.entries(c.confusions).sort((a, b) => b[1] - a[1])[0]
  return {
    n: c.recent.length,
    acc: hits.length / c.recent.length,
    ms: timed.length ? timed.reduce((a, b) => a + b, 0) / timed.length : null,
    lifetimeAcc: c.hits / (c.hits + c.misses),
    topConfusion: top ? top[0] : null,
  }
}

const MIN_SAMPLES = 15

/** Higher = weaker. Characters without enough samples rank first so they get measured. */
export function weakness(s: CharSummary, targetWpm: number): number {
  if (s.n < MIN_SAMPLES || s.acc === null) return 2 + (MIN_SAMPLES - s.n) / MIN_SAMPLES
  const targetMs = 60000 / (targetWpm * 5)
  return (1 - s.acc) * 10 + Math.max(0, (s.ms ?? targetMs) / targetMs - 1)
}

export function heatColor(acc: number | null): string | undefined {
  if (acc === null) return undefined
  if (acc >= 0.97) return 'var(--good)'
  if (acc >= 0.93) return 'var(--ok)'
  if (acc >= 0.88) return 'var(--meh)'
  if (acc >= 0.8) return 'var(--poor)'
  return 'var(--bad)'
}

// Symbols-track keys are "level:part" (as saved before the text track existed); text-track keys are "t level:part".
export const progressKey = (level: Level, part: number) => `${level.track === 'text' ? 't' : ''}${level.id}:${part}`

export const partPassed = (data: Data, level: Level, part: number, target: number) =>
  (data.progress[progressKey(level, part)] ?? 0) >= target

export const levelDone = (data: Data, l: Level, target: number) => l.parts.every((_, i) => partPassed(data, l, i, target))

export function isValidData(x: unknown): x is Data {
  const d = x as Data
  const isObj = (v: unknown) => !!v && typeof v === 'object'
  return (
    isObj(d) &&
    Array.isArray(d.sessions) &&
    isObj(d.progress) &&
    isObj(d.chars) &&
    // summarizeChar reads these on every render; a bad entry would crash the app on each load once saved.
    Object.values(d.chars).every((c) => isObj(c) && Array.isArray(c.recent) && isObj(c.confusions))
  )
}
