import { BASE, BASE_PUNCT, DIGITS, LETTERS, charInfo } from '../data/keymap'
import { ENGLISH } from '../data/words'
import { BASH_FRAGMENTS, REACT_FRAGMENTS } from '../data/fragments'
import type { Level, PartKind } from '../data/levels'

type Rand = () => number

const pick = <T,>(arr: T[], rand: Rand): T => arr[Math.floor(rand() * arr.length)]

function weighted<T>(items: T[], weight: (t: T) => number, rand: Rand): T {
  const total = items.reduce((s, t) => s + weight(t), 0)
  let r = rand() * total
  for (const t of items) if ((r -= weight(t)) < 0) return t
  return items[items.length - 1]
}

const fingerKey = (ch: string) => {
  const i = charInfo(ch)
  return i ? `${i.pos.hand}${i.finger}` : ch
}

/** Random key groups, each typed twice ("([)] ([)]"), avoiding same-finger runs. */
export function keyGroups(keys: string[], weight: (k: string) => number, count: number, rand: Rand = Math.random): string {
  const out: string[] = []
  for (let g = 0; g < count; g++) {
    const len = 3 + Math.floor(rand() * 3)
    let group = ''
    while (group.length < len) {
      const prev = group.at(-1)
      // Same finger twice in a row is only allowed for a doubled key, and never three times.
      let pool = keys.filter((k) => !prev || k === prev || fingerKey(k) !== fingerKey(prev))
      if (prev && group.at(-2) === prev) pool = pool.filter((k) => k !== prev)
      if (!pool.length) pool = keys.filter((k) => k !== prev)
      if (!pool.length) pool = keys
      group += weighted(pool, weight, rand)
    }
    out.push(group, group)
  }
  return out.join(' ')
}

/** typingstudy-style introduction: doubles, pairs, the base key it sits on, then mixed groups. */
export function introText(newKeys: string[], known: string[], rand: Rand = Math.random): string {
  const [a, b] = newKeys
  const lines = [`${a}${a} ${b}${b} ${a}${a} ${b}${b}`, `${a}${b} ${a}${b} ${b}${a} ${b}${a}`]
  const anchor = (k: string) => {
    const i = charInfo(k)
    return i?.layer === 'sym' ? BASE[i.pos.hand][i.pos.row][i.pos.col] : null
  }
  const la = anchor(a)
  const lb = anchor(b)
  if (la && lb) {
    lines.push(`${la}${a}${la}${a} ${lb}${b}${lb}${b} ${la}${a}${la}${a} ${lb}${b}${lb}${b}`)
    lines.push(`${a}${la}${a}${la} ${b}${lb}${b}${lb} ${a}${la}${a}${la} ${b}${lb}${b}${lb}`)
  }
  lines.push(`${a}${a}${a} ${b}${b}${b} ${a}${b}${a}${b} ${b}${a}${b}${a}`)
  // New keys make up ~60% of the mixed groups however many keys are known.
  const newWeight = Math.max(1, known.length * 0.75)
  lines.push(keyGroups([...known, ...newKeys], (k) => (newKeys.includes(k) ? newWeight : 1), 6, rand))
  return lines.join(' ')
}

const WORDS = `user item data name path list value file dir app count state props key id src args line text
home temp log env node test map set get add sum max min next prev done open size port host url api cmd
user res req err msg ref tag row col num str obj arr fn cb out tmp bin lib dist build main init run`.split(/\s+/)

// ¤ is replaced by a word.
const TEMPLATES = [
  '¤()', '(¤)', '¤(¤)', '¤[0]', '[¤]', '¤[¤]', '[¤, ¤]', '¤-¤', '--¤', '-¤', '¤=¤', '¤ = ¤', '¤ == ¤',
  '¤ += ¤', '¤ -= ¤', '{¤}', '¤{}', '{ ¤ }', '{ ¤: ¤ }', '<¤>', '</¤>', '<¤ />', '¤ <= ¤', '¤ >= ¤',
  '¤ => ¤', '(¤) => ¤', '`¤`', '\\¤', '¤\\n', '~/¤', '~¤', '¤ | ¤', '¤ || ¤', '$¤', '${¤}', '$(¤)',
  '$((¤))', '¤ && ¤', '&¤', '#¤', '#{¤}', '*¤', '¤ * ¤', '**¤**', '¤%', '%¤', '^¤', '¤^2', '!¤', '¤!',
  '¤ != ¤', '¤ !== ¤', '¤ === ¤', '@¤', '¤@¤', '¤_¤', '_¤', '__¤__', '¤ + ¤', '¤++', '+¤', '¤;',
  '¤: ¤', "'¤'", '"¤"', '¤, ¤', '¤.¤', '¤/¤', '¤?', '¤?.¤', '¤ ?? ¤', '$¤[@]', '¤[@]', '¤ ~= ¤',
  '¤--', '¤ % ¤', '¤ ^ ¤', '~/¤/¤', '[[ $¤ ]]', '¤ |= ¤', '¤ &= ¤', '<¤>¤</¤>', '`${¤}`',
]

// Not \w: that would let _ through before its level teaches it.
const symbolsOf = (s: string) => [...s].filter((c) => !/[a-zA-Z0-9\s¤]/.test(c))

const fits = (s: string, allowed: Set<string>) => symbolsOf(s).every((c) => allowed.has(c))
const hasAny = (s: string, keys: string[]) => keys.some((k) => s.includes(k))

const fill = (t: string, rand: Rand) => t.replace(/¤/g, () => pick(WORDS, rand))

/** Short words wrapped in symbols, e.g. "items[0] $user (path)". */
export function wordDrill(allowed: Set<string>, focus: string[], count: number, rand: Rand = Math.random, required: string[] = focus): string {
  const usable = TEMPLATES.filter((t) => fits(t, allowed) && hasAny(t, required))
  const nFocus = usable.filter((t) => hasAny(t, focus)).length
  // Templates with a focus key make up ~60% of the drill.
  const focusWeight = nFocus ? Math.max(4, (1.5 * (usable.length - nFocus)) / nFocus) : 1
  const out: string[] = []
  for (let i = 0; i < count && usable.length; i++) {
    out.push(fill(weighted(usable, (t) => (hasAny(t, focus) ? focusWeight : 1), rand), rand))
  }
  return out.join(' ')
}

const FRAGMENTS = [...REACT_FRAGMENTS, ...BASH_FRAGMENTS]

/** Real code lines, one per line, that only use allowed symbols and include a focus key. */
export function codeDrill(allowed: Set<string>, focus: string[], count: number, rand: Rand = Math.random): string {
  const usable = FRAGMENTS.filter((f) => fits(f, allowed) && hasAny(f, focus))
  if (usable.length < 3) return wordDrill(allowed, focus, count * 2, rand)
  const shuffled = [...usable].sort(() => rand() - 0.5)
  const out: string[] = []
  for (let i = 0; i < count; i++) out.push(shuffled[i % shuffled.length])
  return out.join('\n')
}

export function levelText(level: Level, part: PartKind, rand: Rand = Math.random): string {
  if (level.track === 'text' && part === 'words') return textDrill(level.keys, level.newKeys.length ? level.newKeys : level.keys, level.parts.length === 1 ? 40 : 24, rand)
  const focus = level.newKeys.length ? level.newKeys : level.keys
  const allowed = new Set([...level.keys, ...BASE_PUNCT])
  const known = level.keys.filter((k) => !level.newKeys.includes(k))
  switch (part) {
    case 'intro':
      return introText(level.newKeys, known, rand)
    case 'keys':
      // New keys get about half of the drill.
      return keyGroups(level.keys, (k) => (level.newKeys.includes(k) ? Math.max(3, known.length / 2) : 1), 14, rand)
    case 'words':
      return wordDrill(allowed, focus, 16, rand, level.keys)
    case 'code':
      return codeDrill(allowed, focus, level.parts.length === 1 ? 14 : 7, rand)
  }
}

/** Hone lesson: key groups, words and code lines weighted towards weak characters. */
export function honeText(chars: string[], weight: (c: string) => number, focus: string, length: number, rand: Rand = Math.random): string {
  const all = new Set(chars)
  const out: string[] = []
  let len = 0
  while (len < length) {
    const r = rand()
    let piece: string
    if (r < 0.45) piece = keyGroups(chars, (c) => (c === focus ? 6 : weight(c)), 1, rand)
    else if (r < 0.8) piece = wordDrill(all, [focus], 2, rand)
    else piece = codeDrill(all, [focus], 1, rand)
    out.push(piece)
    len += piece.length + 1
  }
  // Hone is a single flowing text; code lines join with spaces here.
  return out.join(' ').replace(/\n/g, ' ')
}

const isUpper = (c: string) => c !== c.toLowerCase()

// How each prose punctuation mark is attached to a word (w) or two words (w, v).
const MARKS: Record<string, (w: string, v: string) => string> = {
  ',': (w) => `${w},`,
  '.': (w) => `${w}.`,
  ';': (w) => `${w};`,
  ':': (w) => `${w}:`,
  '?': (w) => `${w}?`,
  '/': (w, v) => `${w}/${v}`,
  "'": (w) => `'${w}'`,
  '"': (w) => `"${w}"`,
}

/** Prose-like drill of real words using only the given keys; focus keys show up in ~60% of words. */
export function textDrill(keys: string[], focus: string[], count: number, rand: Rand = Math.random): string {
  const allowed = new Set(keys)
  const letters = LETTERS.filter((c) => allowed.has(c))
  const digits = DIGITS.filter((c) => allowed.has(c))
  const marks = BASE_PUNCT.filter((c) => allowed.has(c))
  const fLetters = focus.filter((c) => LETTERS.includes(c))
  // In a review every key is "focus": capitals, numbers and punctuation then keep their background rates.
  const review = focus.length === keys.length
  const fCaps = review ? [] : focus.filter(isUpper)
  const fDigits = review ? [] : focus.filter((c) => DIGITS.includes(c))
  const fMarks = review ? [] : focus.filter((c) => MARKS[c])

  const real = ENGLISH.filter((w) => [...w].every((c) => allowed.has(c)))
  const hits = (w: string) => fLetters.some((c) => w.includes(c)) || fCaps.includes(w[0].toUpperCase())
  const nHits = real.filter(hits).length
  const hitWeight = nHits ? Math.max(4, (1.5 * (real.length - nHits)) / nHits) : 1
  const lw = (c: string) => (fLetters.includes(c) ? Math.max(2, letters.length / 3) : 1)
  // Too few real words early on: made-up words from the taught letters, as keybr does.
  const word = () =>
    real.length >= 10
      ? weighted(real, (w) => (hits(w) ? hitWeight : 1), rand)
      : Array.from({ length: 2 + Math.floor(rand() * 4) }, () => weighted(letters, lw, rand)).join('')

  const out: string[] = []
  for (let i = 0; i < count; i++) {
    if (digits.length && rand() < (fDigits.length ? 0.5 : 0.08)) {
      const pool = fDigits.length ? fDigits : digits
      out.push(Array.from({ length: 1 + Math.floor(rand() * 4) }, () => pick(rand() < 0.7 ? pool : digits, rand)).join(''))
      continue
    }
    let w = word()
    const cap = w[0].toUpperCase()
    const sentenceStart = /[.?]$/.test(out.at(-1) ?? '.')
    if (allowed.has(cap) && (fCaps.includes(cap) ? rand() < 0.7 : sentenceStart || rand() < 0.08)) w = cap + w.slice(1)
    const m = fMarks.length && rand() < 0.5 ? pick(fMarks, rand) : marks.length && rand() < 0.15 ? pick(marks, rand) : null
    if (m) w = MARKS[m](w, word())
    out.push(w)
  }
  return out.join(' ')
}

/** Text-track Hone lesson: key groups and words weighted towards weak keys. */
export function honeProse(chars: string[], weight: (c: string) => number, focus: string, length: number, rand: Rand = Math.random): string {
  const out: string[] = []
  let len = 0
  while (len < length) {
    const piece = rand() < 0.3 ? keyGroups(chars, (c) => (c === focus ? 6 : weight(c)), 1, rand) : textDrill(chars, [focus], 3, rand)
    out.push(piece)
    len += piece.length + 1
  }
  return out.join(' ')
}
