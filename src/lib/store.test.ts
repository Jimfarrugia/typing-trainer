import { describe, expect, it } from 'vitest'
import { EMPTY_DATA, parseBackup } from './store'

describe('parseBackup', () => {
  it('reads a full backup', () => {
    const b = { stats: EMPTY_DATA, settings: { fontSize: 2 }, ui: { level: 3 }, custom: { text: 'x' } }
    expect(parseBackup(JSON.stringify(b))).toEqual(b)
  })
  it('reads an old { data, settings } export', () => {
    expect(parseBackup(JSON.stringify({ data: EMPTY_DATA, settings: { fontSize: 2 } }))).toEqual({ stats: EMPTY_DATA, settings: { fontSize: 2 } })
  })
  it('rejects files that are not backups', () => {
    expect(() => parseBackup('[1]')).toThrow('not a symtype backup')
    expect(() => parseBackup('null')).toThrow('not a symtype backup')
    expect(() => parseBackup('5')).toThrow('not a symtype backup')
    expect(() => parseBackup(JSON.stringify({ stats: { sessions: 'no' } }))).toThrow('stats are malformed')
    expect(() => parseBackup(JSON.stringify({ settings: 5 }))).toThrow('settings is malformed')
    expect(() => parseBackup('{')).toThrow()
  })
})
