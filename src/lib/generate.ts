import { BASE, BASE_PUNCT, charInfo } from '../data/keymap'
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
