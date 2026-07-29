#!/usr/bin/env node
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const cast = JSON.parse(readFileSync(join(root, 'public/data/cast.json'), 'utf8'))
const consent = JSON.parse(readFileSync(join(root, 'public/data/consent.json'), 'utf8'))
const errors = []

const PLACEHOLDER = /^(Steve|Alex)$/i
const deep = cast.characters.filter((c) => c.depthTier === 'ship1_deep')
const deferred = cast.characters.filter((c) => c.depthTier === 'deferred_deep')
const eligible = cast.characters.filter((c) => c.romanceEligible)

if (deep.length !== 6) errors.push(`ship1_deep expected 6, got ${deep.length}`)
if (deferred.length !== 13) errors.push(`deferred_deep expected 13, got ${deferred.length}`)
if (eligible.length !== 19) errors.push(`romanceEligible expected 19, got ${eligible.length}`)
if (cast.ship1DeepMax !== 6) errors.push(`ship1DeepMax must be 6`)
if (cast.ship1DeepEndingIds.length !== 6) errors.push(`ship1DeepEndingIds must list 6`)

const skinCounts = new Map()
for (const c of cast.characters) {
  if (!(c.id in consent.entries)) errors.push(`consent missing ${c.id}`)
  if (PLACEHOLDER.test(c.skinUsername)) errors.push(`placeholder skin ${c.id}=${c.skinUsername}`)
  if (c.romanceEligible) {
    skinCounts.set(c.skinUsername, [...(skinCounts.get(c.skinUsername) || []), c.id])
  }
}
for (const [skin, ids] of skinCounts) {
  if (ids.length > 1) errors.push(`duplicate romance skinUsername ${skin}: ${ids.join(',')}`)
}

function walk(dir, out = []) {
  if (!existsSync(dir)) return out
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) walk(p, out)
    else if (name.endsWith('.json')) out.push(p)
  }
  return out
}

const castIds = new Set(cast.characters.map((c) => c.id))
const spoken = new Set()
for (const file of walk(join(root, 'public/story'))) {
  if (file.includes('/deferred/')) continue
  const ch = JSON.parse(readFileSync(file, 'utf8'))
  for (const n of ch.nodes || []) {
    if (n.speaker && n.speaker !== 'narrator') {
      spoken.add(n.speaker)
      if (!castIds.has(n.speaker)) errors.push(`${file}: unknown speaker ${n.speaker}`)
    }
  }
}
for (const c of cast.characters) {
  if (!spoken.has(c.id)) errors.push(`cast member never speaks: ${c.id}`)
}

if (errors.length) {
  console.error('validate:cast FAILED')
  for (const e of errors) console.error(' -', e)
  process.exit(1)
}
console.log('validate:cast OK')
