#!/usr/bin/env node
/**
 * Minimal static server for dist/ (SPA fallback). No vite preview — fewer moving parts.
 */
import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.join(__dirname, '../dist')
const host = process.env.ZONE_ROMANCE_HOST || '0.0.0.0'
const port = Number(process.env.ZONE_ROMANCE_PORT || 8080)

const MIME = {
  '.webmanifest': 'application/manifest+json',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.ogg': 'audio/ogg',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
}

async function send(res, status, body, type) {
  res.writeHead(status, { 'Content-Type': type || 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=60' })
  res.end(body)
}

async function handler(req, res) {
  try {
    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`)
    let rel = decodeURIComponent(url.pathname)
    if (rel.includes('..')) {
      await send(res, 400, 'Bad path')
      return
    }
    if (rel === '/') rel = '/index.html'
    const filePath = path.join(root, rel)
    let st
    try {
      st = await stat(filePath)
    } catch {
      st = null
    }
    if (!st || !st.isFile()) {
      const index = path.join(root, 'index.html')
      const html = await readFile(index)
      await send(res, 200, html, MIME['.html'])
      return
    }
    const ext = path.extname(filePath).toLowerCase()
    const data = await readFile(filePath)
    await send(res, 200, data, MIME[ext] || 'application/octet-stream')
  } catch (err) {
    console.error('[static-serve]', err)
    if (!res.headersSent) await send(res, 500, 'Server error')
  }
}

const server = createServer((req, res) => {
  void handler(req, res)
})

server.on('error', (err) => {
  console.error('[static-serve] listen error', err.message)
  process.exit(1)
})

const shutdown = () => {
  server.close(() => process.exit(0))
  setTimeout(() => process.exit(0), 3000).unref()
}
process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)

server.listen(port, host, () => {
  console.log(`[static-serve] http://${host}:${port}/ → ${root}`)
})
