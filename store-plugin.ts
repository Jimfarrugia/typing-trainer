// Dev/preview-server endpoints that keep symtype's data as JSON files in ./data.
//   GET /api/store        -> { stats?, settings?, ui?, custom? } (missing files are left out)
//   PUT /api/store/<key>  -> writes data/<key>.json
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { join } from 'node:path'
import type { Plugin } from 'vite'

// SYMTYPE_DATA_DIR lets tests use a scratch folder instead of the real data.
export const DATA_DIR = process.env.SYMTYPE_DATA_DIR ?? join(import.meta.dirname, 'data')
const KEYS = ['stats', 'settings', 'ui', 'custom']
const MAX_BYTES = 20 * 1024 * 1024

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

async function handle(req: IncomingMessage, res: ServerResponse, next: () => void) {
  const m = req.url?.match(/^\/api\/store(?:\/(\w+))?\/?$/)
  if (!m) return next()
  const key = m[1]
  try {
    if (req.method === 'GET' && !key) {
      const out: Record<string, unknown> = {}
      for (const k of KEYS) {
        try {
          out[k] = JSON.parse(await readFile(join(DATA_DIR, `${k}.json`), 'utf8'))
        } catch (e) {
          // A missing file is a fresh start; an unreadable or corrupt one must stop the app, not be overwritten.
          if ((e as NodeJS.ErrnoException).code !== 'ENOENT') throw new Error(`data/${k}.json: ${(e as Error).message}`)
        }
      }
      return send(res, 200, out)
    }
    if (req.method === 'PUT' && key && KEYS.includes(key)) {
      if (!req.headers['content-type']?.startsWith('application/json')) return send(res, 415, { error: 'expected JSON' })
      let value: unknown
      try {
        value = JSON.parse(await readBody(req))
      } catch (e) {
        return send(res, 400, { error: (e as Error).message })
      }
      await mkdir(DATA_DIR, { recursive: true })
      const file = join(DATA_DIR, `${key}.json`)
      // Write then rename so a crash mid-write never leaves a half-written file.
      await writeFile(`${file}.tmp`, JSON.stringify(value, null, 2) + '\n')
      await rename(`${file}.tmp`, file)
      return send(res, 204)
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
