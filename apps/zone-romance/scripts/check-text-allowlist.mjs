#!/usr/bin/env node
/**
 * Allowlist / authorship gates for zone-romance.
 * Modes: daylife | densify | tokens | write-baselines
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const baseDir = join(root, 'scripts/.text-baselines')
const modeIdx = process.argv.indexOf('--mode')
const mode = modeIdx >= 0 ? process.argv[modeIdx + 1] : null

const DENSIFY = {
  'ep3.json': [
    'e3_lost_lozhka',
    'e3_camp_lozhka',
    'e3_lost_marta',
    'e3_dep_MartaDera',
    'e3_lost_crack',
    'e3_sided_g',
    'e3_hist_listen',
    'e3_dep_NE_nektor',
    'e3_lost_vasi',
    'e3_dep_vasikir',
  ],
  'ep4.json': [
    'e4_r_lozhka_open',
    'e4_r_lozhka',
    'e4_r_marta_open',
    'e4_r_marta',
    'e4_r_crack_open',
    'e4_r_crack',
    'e4_r_nox_open',
    'e4_r_nox',
    'e4_r_nektor_open',
    'e4_nektor_one',
    'e4_r_vasi_open',
    'e4_r_vasi',
  ],
  'ep5.json': [
    'e5_chr_say_2',
    'e5_lock_MartaDera',
    'e5_lock_Crackenfog',
    'e5_chr_say_4',
    'e5_lock_Noxikly',
    'e5_lock_NE_nektor',
    'e5_lock_vasikir',
    'e5_chr_say_5',
  ],
  'endings.json': [
    'ending_marta',
    'ending_lozhka',
    'ending_crackenfog',
    'ending_noxikly',
    'ending_nektor',
    'ending_vasikir',
  ],
}

const TOKENS = {
  MartaDera: [/тайг/i, /кошк/i, /биом/i, /раскоп/i],
  lozhka: [/кот/i, /шампиньон/i, /окрошк/i, /КАПС|капс/i, /рыбк/i],
  Crackenfog: [/капсул/i, /доброе утро/i, /фото/i],
  Noxikly: [/тишин/i, /капс/i, /внутренн/i, /склон/i],
  NE_nektor: [/Tenor/i, /гиф/i, /стерео/i, /ментальн/i, /оба/i],
  vasikir: [/доброе утро/i, /спокойной/i, /список|списк/i, /ППЛ|схем/i, /помощник/i],
}

const LI_FILES = {
  MartaDera: ['ending_marta', 'e3_lost_marta', 'e3_dep_MartaDera', 'e4_r_marta', 'e4_r_marta_open', 'e5_lock_MartaDera'],
  lozhka: ['ending_lozhka', 'e3_lost_lozhka', 'e3_camp_lozhka', 'e4_r_lozhka', 'e4_r_lozhka_open', 'e5_chr_say_2'],
  Crackenfog: [
    'ending_crackenfog',
    'e3_lost_crack',
    'e3_sided_g',
    'e4_r_crack',
    'e4_r_crack_open',
    'e5_lock_Crackenfog',
    'e5_chr_say_4',
  ],
  Noxikly: ['ending_noxikly', 'e3_hist_listen', 'e4_r_nox', 'e4_r_nox_open', 'e5_lock_Noxikly'],
  NE_nektor: ['ending_nektor', 'e3_dep_NE_nektor', 'e4_r_nektor_open', 'e4_nektor_one', 'e5_lock_NE_nektor'],
  vasikir: [
    'ending_vasikir',
    'e3_lost_vasi',
    'e3_dep_vasikir',
    'e4_r_vasi',
    'e4_r_vasi_open',
    'e5_lock_vasikir',
    'e5_chr_say_5',
  ],
}

function loadStory(name) {
  return JSON.parse(readFileSync(join(root, 'public/story', name), 'utf8'))
}

function stripText(n) {
  const o = { ...n }
  delete o.text
  return o
}

function hashChapter(ch) {
  return createHash('sha256').update(JSON.stringify(ch)).digest('hex')
}

function writeBaselines() {
  mkdirSync(baseDir, { recursive: true })
  const dl = loadStory('ep_daylife.json')
  writeFileSync(join(baseDir, 'ep_daylife.authored.json'), JSON.stringify(dl, null, 2) + '\n')
  writeFileSync(join(baseDir, 'ep_daylife.hash'), hashChapter(dl) + '\n')
  for (const name of Object.keys(DENSIFY)) {
    writeFileSync(join(baseDir, name), JSON.stringify(loadStory(name), null, 2) + '\n')
  }
  console.log('wrote baselines (authored daylife + densify)')
}

function checkDaylifeBound() {
  const hashPath = join(baseDir, 'ep_daylife.hash')
  const snapPath = join(baseDir, 'ep_daylife.authored.json')
  if (!existsSync(hashPath) || !existsSync(snapPath)) {
    console.error('FAIL: missing authored daylife baseline — run --mode write-baselines')
    process.exit(1)
  }
  const cur = loadStory('ep_daylife.json')
  const expected = readFileSync(hashPath, 'utf8').trim()
  const got = hashChapter(cur)
  if (got !== expected) {
    // allow identical content even if key order differs — compare snap
    const snap = JSON.parse(readFileSync(snapPath, 'utf8'))
    if (JSON.stringify(cur) !== JSON.stringify(snap)) {
      console.error('FAIL daylife authored snapshot drift (update via --mode write-baselines after intentional edit)')
      process.exit(1)
    }
  }
  if (/^dl_hub(_\d+)?$/.test('') || cur.nodes.some((n) => /^dl_hub(_\d+)?$/.test(n.id) || /dl_r\d+_l\d+_/.test(n.id))) {
    console.error('FAIL daylife: hub×8×12 pattern returned')
    process.exit(1)
  }
  console.log('check-text-allowlist daylife OK')
}

function checkDensifyBound() {
  const errs = []
  for (const [name, ids] of Object.entries(DENSIFY)) {
    const allow = new Set(ids)
    const basePath = join(baseDir, name)
    if (!existsSync(basePath)) {
      console.error(`FAIL: missing baseline ${name}`)
      process.exit(1)
    }
    const base = JSON.parse(readFileSync(basePath, 'utf8'))
    const cur = loadStory(name)
    const baseMap = new Map(base.nodes.map((n) => [n.id, n]))
    for (const n of cur.nodes) {
      const b = baseMap.get(n.id)
      if (!b) {
        errs.push(`${name} new node ${n.id}`)
        continue
      }
      const textChanged = (n.text || '') !== (b.text || '')
      if (textChanged && !allow.has(n.id)) errs.push(`${name} off-allowlist text: ${n.id}`)
      if (JSON.stringify(stripText(n)) !== JSON.stringify(stripText(b))) errs.push(`${name} non-text ${n.id}`)
    }
  }
  if (errs.length) {
    console.error('FAIL densify allowlist:\n' + errs.slice(0, 40).join('\n'))
    process.exit(1)
  }
  console.log('check-text-allowlist densify OK')
}

function checkTokens() {
  const blobs = {}
  for (const [name, ids] of Object.entries(DENSIFY)) {
    const cur = loadStory(name)
    const map = new Map(cur.nodes.map((n) => [n.id, n]))
    for (const id of ids) {
      const n = map.get(id)
      if (!n) {
        console.error(`FAIL tokens: missing ${id}`)
        process.exit(1)
      }
      blobs[id] = n.text || ''
    }
  }
  const misses = []
  for (const [li, ids] of Object.entries(LI_FILES)) {
    const text = ids.map((id) => blobs[id] || '').join('\n')
    if (!TOKENS[li].some((re) => re.test(text))) misses.push(li)
  }
  const all = Object.values(blobs).join('\n')
  if (![/Cobblemon/i, /Bioshock/i, /воронк/i, /ППЛ/].some((re) => re.test(all))) {
    console.error('FAIL tokens: no project noun in densify corpus')
    process.exit(1)
  }
  if (misses.length) {
    console.error(`FAIL tokens: ${misses.join(', ')}`)
    process.exit(1)
  }
  console.log('check-text-allowlist tokens OK')
}

if (!mode || mode === 'help' || process.argv.includes('--help')) {
  console.log('Usage: node scripts/check-text-allowlist.mjs --mode daylife|densify|tokens|write-baselines')
  process.exit(0)
}

if (mode === 'write-baselines') writeBaselines()
else if (mode === 'daylife') checkDaylifeBound()
else if (mode === 'densify') checkDensifyBound()
else if (mode === 'tokens') checkTokens()
else {
  console.error(`Unknown mode: ${mode}`)
  process.exit(1)
}
