#!/usr/bin/env node
/** Exit 0 when the game is reachable and core data loads. */
const base = (process.env.ZONE_ROMANCE_URL || 'http://127.0.0.1:8080').replace(/\/$/, '')
const paths = ['/', '/data/cast.json', '/story/ep1.json', '/index.html']

async function check(p) {
  const url = base + p
  const res = await fetch(url, { signal: AbortSignal.timeout(8000) })
  if (!res.ok) throw new Error(`${p} → HTTP ${res.status}`)
  if (p.endsWith('.json')) {
    const j = await res.json()
    if (p.includes('cast') && !j.characters?.length) throw new Error('cast.json empty')
    if (p.includes('ep1') && !j.nodes) throw new Error('ep1.json invalid')
  }
}

async function main() {
  for (const p of paths) await check(p)
  console.log(`healthcheck OK ${base}`)
}

main().catch((e) => {
  console.error('healthcheck FAIL', e.message || e)
  process.exit(1)
})
