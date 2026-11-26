import { BASE_PUNCT, SYM_CHARS } from './keymap'

export type PartKind = 'intro' | 'keys' | 'words' | 'code'

export interface Level {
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

export const LEVELS: Level[] = (() => {
  const keys: string[] = []
  return PLAN.map((p, i) => {
    if (typeof p === 'string') {
      const parts: PartKind[] = p.startsWith('mastery') ? ['code'] : ['keys', 'words', 'code']
      return { id: i + 1, title: p, newKeys: [], keys: [...keys], parts }
    }
    const newKeys = [...p[0]]
    keys.push(...newKeys)
    return { id: i + 1, title: p[1], newKeys, keys: [...keys], parts: ['intro', 'keys', 'words', 'code'] as PartKind[] }
  })
})()

// Sanity: the plan teaches every tracked character exactly once.
const taught = LEVELS.flatMap((l) => l.newKeys)
console.assert(
  taught.length === SYM_CHARS.length + BASE_PUNCT.length && new Set(taught).size === taught.length,
  'level plan must teach each symbol once',
)
