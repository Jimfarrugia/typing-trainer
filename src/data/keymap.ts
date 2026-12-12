// Mirrors config/lily58.keymap in github.com/Jimfarrugia/zmk-config-silakka54-wireless.
// Each half is 4 rows x 6 columns, listed left to right as drawn on the board.

export type Hand = 'L' | 'R'
export type Finger = 'pinky' | 'ring' | 'middle' | 'index' | 'thumb'
export type Layer = 'base' | 'sym'

export interface KeyPos {
  hand: Hand
  row: number // 0 number row, 1 top, 2 home, 3 bottom, 4 thumbs
  col: number // left to right within the half
}

export interface CharInfo {
  pos: KeyPos
  layer: Layer
  shift: boolean
  finger: Finger
}

type Rows = string[][]

export const BASE: Record<Hand, Rows> = {
  L: [
    ['`', '1', '2', '3', '4', '5'],
    ['Tab', 'q', 'w', 'e', 'r', 't'],
    ['Esc', 'a', 's', 'd', 'f', 'g'],
    ['⇧', 'z', 'x', 'c', 'v', 'b'],
    ['Alt', 'GUI', 'Space'],
  ],
  R: [
    ['6', '7', '8', '9', '0', '='],
    ['y', 'u', 'i', 'o', 'p', '-'],
    ['h', 'j', 'k', 'l', ';', "'"],
    ['n', 'm', ',', '.', '/', 'Caps'],
    ['Bksp', 'Enter', 'Del'],
  ],
}

// Shifted legends drawn small on base keys.
export const BASE_SHIFT: Record<string, string> = { "'": '"', ';': ':', '/': '?' }

export const SYM: Record<Hand, Rows> = {
  L: [
    ['F1', 'F2', 'F3', 'F4', 'F5', 'F6'],
    ['', '!', '@', '#', '$', '%'],
    ['HOLD', '`', '-', '[', '(', '~'],
    ['', '~', '_', '{', '<', ''],
    ['', '', ''],
  ],
  R: [
    ['F7', 'F8', 'F9', 'F10', 'F11', 'F12'],
    ['^', '&', '*', '(', ')', ''],
    ['|', ')', ']', '=', '\\', 'HOLD'],
    ['', '>', '}', '+', '|', ''],
    ['', '', ''],
  ],
}

// Duplicate symbols the lessons ignore: the home-row copies are the ones taught.
export const SYM_ALT = new Set(['R1,3', 'R1,4', 'L3,1', 'R3,4'])

const FINGERS: Record<Hand, Finger[]> = {
  L: ['pinky', 'pinky', 'ring', 'middle', 'index', 'index'],
  R: ['index', 'index', 'middle', 'ring', 'pinky', 'pinky'],
}

export const fingerOf = (p: KeyPos): Finger => (p.row === 4 ? 'thumb' : FINGERS[p.hand][p.col])

export const HOLD_KEY: Record<Hand, KeyPos> = {
  L: { hand: 'L', row: 2, col: 0 }, // Esc
  R: { hand: 'R', row: 2, col: 5 }, // '
}
export const SHIFT_KEY: KeyPos = { hand: 'L', row: 3, col: 0 }

const CHARS = new Map<string, CharInfo>()

function add(ch: string, pos: KeyPos, layer: Layer, shift: boolean) {
  if (!CHARS.has(ch)) CHARS.set(ch, { pos, layer, shift, finger: fingerOf(pos) })
}

// Symbols layer first so ` - = point at their Symbols-layer home.
for (const hand of ['L', 'R'] as Hand[]) {
  SYM[hand].forEach((row, r) =>
    row.forEach((k, col) => {
      if (k.length === 1 && !SYM_ALT.has(`${hand}${r},${col}`)) add(k, { hand, row: r, col }, 'sym', false)
    }),
  )
}
for (const hand of ['L', 'R'] as Hand[]) {
  BASE[hand].forEach((row, r) =>
    row.forEach((k, col) => {
      const pos = { hand, row: r, col }
      if (k.length === 1) {
        add(k, pos, 'base', false)
        if (/[a-z]/.test(k)) add(k.toUpperCase(), pos, 'base', true)
        if (BASE_SHIFT[k]) add(BASE_SHIFT[k], pos, 'base', true)
      }
    }),
  )
}
add(' ', { hand: 'L', row: 4, col: 2 }, 'base', false)
add('\n', { hand: 'R', row: 4, col: 1 }, 'base', false)

export const charInfo = (ch: string): CharInfo | undefined => CHARS.get(ch)

// The 24 Symbols-layer characters, in the order the training levels introduce them.
export const SYM_CHARS = [...'()[]-={}<>`\\~|$&#*%^!@_+']
export const BASE_PUNCT = [...';:\'",./?']
export const TRACKED = [...SYM_CHARS, ...BASE_PUNCT]
// Text track: per-key stats for letters, prose punctuation and digits (capitals count under neither).
export const LETTERS = [...'abcdefghijklmnopqrstuvwxyz']
export const DIGITS = [...'1234567890']
export const TEXT_TRACKED = [...LETTERS, ...BASE_PUNCT, ...DIGITS]
export const ALL_TRACKED = [...SYM_CHARS, ...TEXT_TRACKED]

/** Keys to press for a character, e.g. "hold ' + F". */
export function describe(ch: string): string {
  const info = charInfo(ch)
  if (!info) return ''
  const { hand, row, col } = info.pos
  const key = BASE[hand][row][col].toUpperCase()
  if (info.layer === 'sym') return `hold ${hand === 'L' ? "'" : 'Esc'} + ${key}`
  return info.shift ? `shift + ${key}` : key
}

export const posKey = (p: KeyPos) => `${p.hand}${p.row},${p.col}`

/** Printable form of a character for labels. */
export const show = (ch: string) => (ch === ' ' ? '␣' : ch === '\n' ? '↵' : ch)
