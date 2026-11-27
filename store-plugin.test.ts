import { mkdtemp, readFile, writeFile } from 'node:fs/promises'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import { describe, expect, it } from 'vitest'

const dir = await mkdtemp(join(tmpdir(), 'symtype-'))
process.env.SYMTYPE_DATA_DIR = dir // read when store-plugin is imported
const { handle } = await import('./store-plugin.ts')

async function call(method: string, url: string, body?: string, version?: string) {
  const req = Object.assign(Readable.from(body === undefined ? [] : [Buffer.from(body)]), {
    method,
    url,
    headers: { 'content-type': 'application/json', ...(version === undefined ? {} : { 'x-base-version': version }) },
  }) as unknown as IncomingMessage
  const out = { status: 0, body: undefined as unknown }
  const res = {
    setHeader() {},
    end(s?: string) {
      out.body = s ? JSON.parse(s) : undefined
    },
    set statusCode(v: number) {
      out.status = v
    },
  } as unknown as ServerResponse
  await handle(req, res, () => {})
  return out as { status: number; body: any }
}

const file = join(dir, 'stats.json')

describe('store plugin', () => {
  it('refuses to load a corrupt file instead of letting the app overwrite it', async () => {
    await writeFile(file, '{"sessions": [')
    const r = await call('GET', '/api/store')
    expect(r.status).toBe(500)
    expect(r.body.error).toContain('data/stats.json')
    expect(await readFile(file, 'utf8')).toBe('{"sessions": [')
  })

  it('writes with the current version and refuses a stale or missing one', async () => {
    await writeFile(file, '{"n": 1}')
    const { versions } = (await call('GET', '/api/store')).body
    const first = await call('PUT', '/api/store/stats', '{"n": 2}', versions.stats)
    expect(first.status).toBe(200)

    // Another window still holds the version from before that write.
    expect((await call('PUT', '/api/store/stats', '{"n": 3}', versions.stats)).status).toBe(409)
    expect((await call('PUT', '/api/store/stats', '{"n": 3}')).status).toBe(409)
    expect(JSON.parse(await readFile(file, 'utf8'))).toEqual({ n: 2 })

    expect((await call('PUT', '/api/store/stats', '{"n": 3}', first.body.version)).status).toBe(200)
    expect(JSON.parse(await readFile(file, 'utf8'))).toEqual({ n: 3 })
  })

  it("creates a missing file only when the writer saw it as missing ('')", async () => {
    expect((await call('PUT', '/api/store/ui', '{"view": "hone"}', '')).status).toBe(200)
    expect((await call('PUT', '/api/store/custom', '{}', 'abc')).status).toBe(409)
  })
})
