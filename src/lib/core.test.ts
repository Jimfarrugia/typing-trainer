import { describe as suite, expect, it } from 'vitest'
import { IDLE_MS, backspace, newTest, summarize, typeChar } from './engine'
import { honeProse, keyGroups, levelText } from './generate'
import { normalize, splitPages } from './text'
import { LEVELS, TEXT_LEVELS, practiceLevel } from '../data/levels'
import { progressKey } from './store'
import { ENGLISH } from '../data/words'
import { BASE_PUNCT, TEXT_TRACKED, TRACKED, charInfo, describe } from '../data/keymap'

const typeAll = (target: string, input: string, stop = false) =>
  [...input].reduce((s, ch, i) => typeChar(s, ch, i * 100, stop), newTest(target))

// Deterministic RNG for generator tests.
const rng = (seed = 1) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646

suite('keymap', () => {
  it('teaches home-row copies of duplicated symbols', () => {
    expect(describe('(')).toBe("hold ' + F")
    expect(describe(')')).toBe('hold Esc + J')
    expect(describe('~')).toBe("hold ' + G")
    expect(describe('|')).toBe('hold Esc + H')
    expect(describe('"')).toBe("shift + '")
  })
  it('knows every tracked character', () => {
    for (const c of TRACKED) expect(charInfo(c), c).toBeDefined()
  })
})

suite('engine', () => {
  it('scores keystroke accuracy and finishes', () => {
    const s = typeAll('a(b)', 'a(x)')
    expect(s.done).toBe(true)
    const r = summarize(s)
    expect(r.errors).toBe(1)
    expect(r.acc).toBe(75)
    expect(r.correct).toBe(3)
    expect(r.text).toBe('a(b)')
    expect(r.strokes.filter((k) => !k.ok).map((k) => k.pos)).toEqual([2])
  })
  it('fills indentation after Enter and removes it with the newline', () => {
    let s = typeAll('{\n  x\n}', '{\n')
    expect(s.entries.map((e) => e.ch).join('')).toBe('{\n  ')
    s = backspace(s)
    expect(s.entries.map((e) => e.ch).join('')).toBe('{')
  })
  it('ctrl+backspace deletes the current word', () => {
    const s = backspace(typeAll('foo bar', 'foo ba'), true)
    expect(s.entries.length).toBe(4)
  })
  it('counts a long pause as only IDLE_MS', () => {
    let s = newTest('abc')
    s = typeChar(s, 'a', 0)
    s = typeChar(s, 'b', 1000)
    s = typeChar(s, 'c', 61000) // a minute away
    const r = summarize(s)
    expect(r.ms).toBe(1000 + IDLE_MS)
    expect(r.perSecond.length).toBe(4)
  })
  it('stop-on-error does not advance', () => {
    const s = typeAll('ab', 'xa', true)
    expect(s.entries.length).toBe(1)
    expect(s.strokes.length).toBe(2)
  })
})

suite('generators', () => {
  it('never puts the same finger on two different keys in a row', () => {
    const keys = [...'()[]-={}']
    const text = keyGroups(keys, () => 1, 200, rng())
    for (const g of text.split(' ')) {
      for (let i = 1; i < g.length; i++) {
        if (g[i] === g[i - 1]) continue
        const a = charInfo(g[i])!
        const b = charInfo(g[i - 1])!
        expect(`${a.pos.hand}${a.finger}` === `${b.pos.hand}${b.finger}`, `${g}`).toBe(false)
      }
    }
  })
  it('only uses symbols each level has taught', () => {
    for (const level of LEVELS) {
      const allowed = new Set([...level.keys, ...BASE_PUNCT])
      for (const part of level.parts) {
        const text = levelText(level, part, rng(level.id))
        expect(text.length, `${level.id} ${part}`).toBeGreaterThan(40)
        const bad = [...text].filter((c) => !/[a-zA-Z0-9\s]/.test(c) && !allowed.has(c))
        expect(bad, `level ${level.id} ${part}: ${text}`).toEqual([])
      }
    }
  })
  it('text levels only use keys they have taught', () => {
    for (const level of TEXT_LEVELS) {
      const allowed = new Set([...level.keys, ' '])
      for (const part of level.parts) {
        const text = levelText(level, part, rng(level.id))
        expect(text.length, `${level.id} ${part}`).toBeGreaterThan(40)
        const bad = [...text].filter((c) => !allowed.has(c))
        expect(bad, `text level ${level.id} ${part}: ${text}`).toEqual([])
      }
    }
  })
  it('text drills use real words once there are enough letters', () => {
    const words = levelText(TEXT_LEVELS[8], 'words', rng()).split(' ') // review after f j d k s l a ; g h r u e i
    expect(words.every((w) => ENGLISH.includes(w.replace(/;$/, ''))), words.join(' ')).toBe(true)
  })
  it('text hone focuses on the weak key', () => {
    const text = honeProse(TEXT_TRACKED, () => 1, 'q', 300, rng())
    expect(text.split('q').length - 1).toBeGreaterThan(5)
  })
  it('keeps the symbols progress keys and separates the text track', () => {
    expect(progressKey(LEVELS[2], 1)).toBe('3:1')
    expect(progressKey(TEXT_LEVELS[2], 1)).toBe('t3:1')
  })
  it('anchors new symbols to the base key they share', () => {
    expect(levelText(LEVELS[0], 'intro', rng())).toContain('f(f( j)j)')
  })
})

suite('custom text', () => {
  it('normalizes smart punctuation', () => {
    expect(normalize('“Hi” — it’s café…\n\nok')).toBe('"Hi" - it\'s cafe... ok')
  })
  it('pages cover the whole text', () => {
    const text = normalize('Lorem ipsum dolor sit amet. '.repeat(400))
    const pages = splitPages(text, 350)
    expect(pages.join(' ')).toBe(text)
    expect(Math.max(...pages.map((p) => p.length))).toBeLessThanOrEqual(455)
  })
})

suite('practice', () => {
  it('builds a non-empty lesson for any single key or pair', () => {
    for (const track of ['symbols', 'text'] as const) {
      const keys = (track === 'text' ? TEXT_LEVELS : LEVELS).flatMap((l) => l.newKeys)
      for (const picks of [...keys.map((k) => [k]), [keys[3], keys[17]]]) {
        const level = practiceLevel(track, picks)
        for (const part of level.parts) expect(levelText(level, part, rng(7)).trim(), `${track} ${picks} ${part}`).not.toBe('')
      }
    }
  })
})
