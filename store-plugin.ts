// Dev/preview-server endpoints that keep symtype's data as JSON files in ./data.
//   GET /api/store        -> { data: { stats?, settings?, ui?, custom? }, versions } (missing files are left out of data)
//   PUT /api/store/<key>  -> writes data/<key>.json, returns { version }
// Every PUT must send X-Base-Version: the version it last saw ('' for a missing file).
// A different version means another tab or device wrote first, so the PUT gets 409 instead of overwriting it.
import { createHash } from 'node:crypto'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { join } from 'node:path'
import type { Plugin } from 'vite'

// SYMTYPE_DATA_DIR lets tests use a scratch folder instead of the real data.
export const DATA_DIR = process.env.SYMTYPE_DATA_DIR ?? join(import.meta.dirname, 'data')
const KEYS = ['stats', 'settings', 'ui', 'custom']
const MAX_BYTES = 20 * 1024 * 1024

const versionOf = (text: string) => createHash('sha1').update(text).digest('hex')

/** File text, or null if it doesn't exist. Any other read error is thrown. */
async function readText(key: string): Promise<string | null> {
  try {
    return await readFile(join(DATA_DIR, `${key}.json`), 'utf8')
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') return null
    throw new Error(`data/${key}.json: ${(e as Error).message}`)
  }
}

// One write per key at a time, so the version check and the write can't interleave.
const queue: Record<string, Promise<unknown>> = {}
function serial<T>(key: string, f: () => Promise<T>): Promise<T> {
  const p = (queue[key] ?? Promise.resolve()).then(f)
  queue[key] = p.catch(() => {})
  return p
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = []
    let size = 0
    req.on('data', (c: Buffer) => {
      size += c.length
      if (size > MAX_BYTES) {
        reject(new Error('body too large'))
        req.destroy()
      } else chunks.push(c)
    })
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
    req.on('error', reject)
  })
}

function send(res: ServerResponse, status: number, body?: unknown) {
  res.statusCode = status
  if (body === undefined) return res.end()
  res.setHeader('Content-Type', 'application/json')
  res.end(JSON.stringify(body))
}

export async function handle(req: IncomingMessage, res: ServerResponse, next: () => void) {
  const m = req.url?.match(/^\/api\/store(?:\/(\w+))?\/?$/)
  if (!m) return next()
  const key = m[1]
  try {
    if (req.method === 'GET' && !key) {
      const data: Record<string, unknown> = {}
      const versions: Record<string, string> = {}
      for (const k of KEYS) {
        const text = await readText(k)
        // A missing file is a fresh start; a corrupt one must stop the app, not be overwritten.
        if (text === null) continue
        try {
          data[k] = JSON.parse(text)
        } catch (e) {
          throw new Error(`data/${k}.json: ${(e as Error).message}`)
        }
        versions[k] = versionOf(text)
      }
      return send(res, 200, { data, versions })
    }
    if (req.method === 'PUT' && key && KEYS.includes(key)) {
      if (!req.headers['content-type']?.startsWith('application/json')) return send(res, 415, { error: 'expected JSON' })
      let value: unknown
      try {
        value = JSON.parse(await readBody(req))
      } catch (e) {
        return send(res, 400, { error: (e as Error).message })
      }
      const base = req.headers['x-base-version']
      const result = await serial(key, async () => {
        const current = await readText(key)
        if (base !== (current === null ? '' : versionOf(current))) return null
        await mkdir(DATA_DIR, { recursive: true })
        const file = join(DATA_DIR, `${key}.json`)
        const text = JSON.stringify(value, null, 2) + '\n'
        // Write then rename so a crash mid-write never leaves a half-written file.
        await writeFile(`${file}.tmp`, text)
        await rename(`${file}.tmp`, file)
        return versionOf(text)
      })
      if (result === null) return send(res, 409, { error: 'changed in another window or device' })
      return send(res, 200, { version: result })
    }
    send(res, 404, { error: 'unknown store route' })
  } catch (e) {
    send(res, 500, { error: (e as Error).message })
  }
}

export function storePlugin(): Plugin {
  return {
    name: 'symtype-store',
    configureServer: (server) => void server.middlewares.use(handle),
    configurePreviewServer: (server) => void server.middlewares.use(handle),
  }
}
