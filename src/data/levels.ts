import { BASE_PUNCT, DIGITS, LETTERS, SYM_CHARS } from './keymap'

export type Track = 'symbols' | 'text'

export type PartKind = 'intro' | 'keys' | 'words' | 'code'

export interface Level {
  track: Track
  id: number
  title: string
  newKeys: string[] // empty for review levels
  keys: string[] // everything taught so far, including newKeys
  parts: PartKind[]
}

export const PART_NAMES: Record<PartKind, string> = {
  intro: 'new keys',
  keys: 'key drill',
  words: 'word drill',
  code: 'code',
}

// Mirror pairs (same finger on each hand) like typingstudy, home row first,
// most-used-in-code first, a review after every few new pairs.
const PLAN: (string | [string, string])[] = [
  ['()', 'parentheses'],
  ['[]', 'square brackets'],
  ['-=', 'minus and equals'],
  'review: home row',
  ['{}', 'braces'],
  ['<>', 'angle brackets'],
  'review: all brackets',
  ['`\\', 'backtick and backslash'],
  ['~|', 'tilde and pipe'],
  'review: home and bottom rows',
  ['$&', 'dollar and ampersand'],
  ['#*', 'hash and asterisk'],
  ['%^', 'percent and caret'],
  ['!@', 'bang and at'],
  ['_+', 'underscore and plus'],
  'review: whole symbols layer',
  [';:', 'semicolon and colon'],
  ['\'"', 'quotes'],
  [',.', 'comma and period'],
  ['/?', 'slash and question mark'],
  'review: everything',
  'mastery: real code',
]

// Same idea for prose: home row outward in mirrored pairs, then capitals, shifted punctuation and numbers.
const TEXT_PLAN: (string | [string, string])[] = [
  ['fj', 'index fingers'],
  ['dk', 'middle fingers'],
  ['sl', 'ring fingers'],
  ['a;', 'pinkies'],
  'review: home row',
  ['gh', 'inner home row'],
  ['ru', 'top row: index'],
  ['ei', 'top row: middle'],
  'review: home row and top centre',
  ['ty', 'top row: inner'],
  ['wo', 'top row: ring'],
  ['qp', 'top row: pinky'],
  'review: top row',
  ['vm', 'bottom row: index'],
  ['c,', 'bottom row: middle'],
  ['x.', 'bottom row: ring'],
  ['bn', 'bottom row: inner'],
  ['z/', 'bottom row: pinky'],
  'review: all letters',
  ['QWERTASDFGZXCVB', 'capitals: left hand'],
  ['YUIOPHJKLNM', 'capitals: right hand'],
  ['\'"', 'quotes'],
  [':?', 'colon and question mark'],
  'review: prose',
  ['12345', 'numbers: left hand'],
  ['67890', 'numbers: right hand'],
  'review: everything',
  'mastery: prose',
]

function build(track: Track, plan: (string | [string, string])[], extra: PartKind[], mastery: PartKind): Level[] {
  const keys: string[] = []
  return plan.map((p, i) => {
    if (typeof p === 'string') {
      const parts: PartKind[] = p.startsWith('mastery') ? [mastery] : ['keys', 'words', ...extra]
      return { track, id: i + 1, title: p, newKeys: [], keys: [...keys], parts }
    }
    const newKeys = [...p[0]]
    keys.push(...newKeys)
    // The intro drill is built for a pair of keys.
    const parts: PartKind[] = [...(newKeys.length === 2 ? ['intro' as const] : []), 'keys', 'words', ...extra]
    return { track, id: i + 1, title: p[1], newKeys, keys: [...keys], parts }
  })
}

export const LEVELS = build('symbols', PLAN, ['code'], 'code')
export const TEXT_LEVELS = build('text', TEXT_PLAN, [], 'words')
export const TRACK_LEVELS: Record<Track, Level[]> = { symbols: LEVELS, text: TEXT_LEVELS }

const PARTNER: Record<string, string> = { '(': ')', ')': '(', '[': ']', ']': '[', '{': '}', '}': '{', '<': '>', '>': '<' }

/** A lesson level made from the picked keys. Text lessons keep every letter so the words are real;
 *  a lone bracket brings its partner, since every bracket word needs both. */
export function practiceLevel(track: Track, picks: string[]): Level {
  const extra = track === 'text' ? LETTERS : picks.flatMap((k) => PARTNER[k] ?? [])
  const keys = [...new Set([...picks, ...extra])]
  const parts: PartKind[] = [...(picks.length === 2 ? ['intro' as const] : []), 'keys', 'words', ...(track === 'symbols' ? ['code' as const] : [])]
  return { track, id: 0, title: 'practice', newKeys: picks, keys, parts }
}

// Sanity: each plan teaches every tracked character exactly once.
const teachesOnce = (levels: Level[], chars: string[]) => {
  const taught = levels.flatMap((l) => l.newKeys)
  return taught.length === chars.length && new Set(taught).size === taught.length && chars.every((c) => taught.includes(c))
}
console.assert(teachesOnce(LEVELS, [...SYM_CHARS, ...BASE_PUNCT]), 'symbol plan must teach each symbol once')
console.assert(
  teachesOnce(TEXT_LEVELS, [...LETTERS, ...LETTERS.map((c) => c.toUpperCase()), ...BASE_PUNCT, ...DIGITS]),
  'text plan must teach each key once',
)
