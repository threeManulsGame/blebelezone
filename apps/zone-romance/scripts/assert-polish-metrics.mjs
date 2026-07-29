#!/usr/bin/env node
/**
 * Polish acceptance metrics for Zone Romance sell-quality waves.
 * Flags: --help --baseline-write --check-topo --check-pads --check-daylife
 *        --check-nox --check-crush --check-bg-keys --check-soft-bgm --all
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = join(__dirname, '..')
const storyDir = join(root, 'public/story')
const castPath = join(root, 'public/data/cast.json')
const topoPath = join(root, '.polish-topo-baseline.json')

const CRUSH_ENDING_IDS = [
  'ending_salt',
  'ending_apollon',
  'ending_wulfus',
  'ending_catanser',
  'ending_kapial',
  'ending_mel',
  'ending_more',
  'ending_maysi',
  'ending_segik',
  'ending_trepang',
  'ending_rybak',
  'ending_oniscidea',
  'ending_tz055',
]

const NOX_NODES = ['e3_05', 'e3_dep_Noxikly']
const NOX_CAPS = ['ЭЛЕКТРОХИМИЯ', 'ВНУТРЕННЯЯ ТИШИНА']

function loadJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'))
}

function topoFingerprint(chapter) {
  const nodes = [...(chapter.nodes || [])].sort((a, b) => String(a.id).localeCompare(String(b.id)))
  const slim = nodes.map((n) => {
    const o = {
      id: n.id,
      type: n.type,
      next: n.next ?? null,
      speaker: n.speaker ?? null,
    }
    if (n.type === 'choice' && Array.isArray(n.options)) {
      o.options = n.options.map((opt) => ({
        next: opt.next ?? null,
        effects: opt.effects ?? null,
        requireFlags: opt.requireFlags ?? null,
      }))
    }
    if (n.effects) o.effects = n.effects
    if (n.endingId) o.endingId = n.endingId
    return o
  })
  return createHash('sha256').update(JSON.stringify({ id: chapter.id, start: chapter.start, nodes: slim })).digest('hex')
}

function storyFiles() {
  return ['ep1', 'ep2', 'ep_zone', 'ep_voices', 'ep_chaos', 'ep_daylife', 'ep3', 'ep4', 'ep5', 'endings'].map((id) =>
    join(storyDir, `${id}.json`),
  )
}

function writeBaseline() {
  const baseline = {}
  for (const f of storyFiles()) {
    const ch = loadJson(f)
    baseline[ch.id || f] = topoFingerprint(ch)
  }
  writeFileSync(topoPath, JSON.stringify(baseline, null, 2) + '\n')
  console.log('baseline-write OK', topoPath)
}

function checkTopo() {
  if (!existsSync(topoPath)) {
    console.error('FAIL topo: missing baseline', topoPath)
    process.exit(1)
  }
  const baseline = loadJson(topoPath)
  const errors = []
  for (const f of storyFiles()) {
    const ch = loadJson(f)
    const key = ch.id || f
    const fp = topoFingerprint(ch)
    if (baseline[key] !== fp) errors.push(`${key}: topology changed`)
  }
  if (errors.length) {
    console.error('FAIL topo:\n' + errors.join('\n'))
    process.exit(1)
  }
  console.log('check-topo OK')
}

function checkPads() {
  const ep5 = loadJson(join(storyDir, 'ep5.json'))
  const pads = ep5.nodes.filter((n) => String(n.id || '').startsWith('ep5_pad'))
  const texts = pads.map((n) => n.text || '')
  const unique = new Set(texts)
  if (pads.length < 40) {
    console.error(`FAIL pads: count ${pads.length} < 40`)
    process.exit(1)
  }
  if (unique.size !== texts.length) {
    console.error(`FAIL pads: unique ${unique.size} / ${texts.length}`)
    process.exit(1)
  }

  const zone = loadJson(join(storyDir, 'ep_zone.json'))
  const ez = zone.nodes.filter((n) => String(n.id || '').startsWith('ez_bulk_'))
  const ezTexts = ez.map((n) => n.text || '')
  if (ez.length !== 40 || new Set(ezTexts).size !== ezTexts.length) {
    console.error(`FAIL ez_bulk: count ${ez.length} unique ${new Set(ezTexts).size}`)
    process.exit(1)
  }
  if (ezTexts.some((t) => !String(t).trim())) {
    console.error('FAIL ez_bulk: empty text')
    process.exit(1)
  }

  const chaos = loadJson(join(storyDir, 'ep_chaos.json'))
  const ec = chaos.nodes.filter((n) => String(n.id || '').startsWith('ec_pad_'))
  const ecTexts = ec.map((n) => n.text || '')
  if (ec.length !== 25 || new Set(ecTexts).size !== ecTexts.length) {
    console.error(`FAIL ec_pad: count ${ec.length} unique ${new Set(ecTexts).size}`)
    process.exit(1)
  }
  if (ecTexts.some((t) => !String(t).trim())) {
    console.error('FAIL ec_pad: empty text')
    process.exit(1)
  }

  console.log(`check-pads OK ${texts.length} ez_bulk=${ez.length} ec_pad=${ec.length}`)
}

function checkDaylife() {
  const dl = loadJson(join(storyDir, 'ep_daylife.json'))
  const nCount = (dl.nodes || []).length
  const says = dl.nodes.filter((n) => n.type === 'say').map((n) => (n.text || '').trim())
  const choices = []
  for (const n of dl.nodes) {
    if (n.type !== 'choice') continue
    for (const o of n.options || []) choices.push((o.text || '').trim())
  }
  const sayRatio = new Set(says).size / Math.max(says.length, 1)
  const choiceRatio = new Set(choices).size / Math.max(choices.length, 1)
  const okSay = sayRatio >= 0.85
  const okChoice = choiceRatio >= 0.5
  const habitHits = dl.nodes.filter((n) => /привычк/i.test(n.text || '')).map((n) => n.id)
  const refrainHits = dl.nodes.filter((n) => (n.text || '').includes('держит Зону каждый день')).map((n) => n.id)
  const hubHits = dl.nodes.filter((n) => /^dl_hub(_\d+)?$/.test(n.id)).map((n) => n.id)
  const gridHits = dl.nodes.filter((n) => /dl_r\d+_l\d+_/.test(n.id)).map((n) => n.id)
  const stems = ['В чате Зоны', 'Что делаете', 'Ещё один шаг']
  const stemHits = {}
  for (const s of stems) {
    stemHits[s] = dl.nodes.filter((n) => (n.text || '').includes(s)).map((n) => n.id)
  }
  console.log(
    JSON.stringify({
      nodes: nCount,
      sayRatio: +sayRatio.toFixed(4),
      choiceRatio: +choiceRatio.toFixed(4),
      okSay,
      okChoice,
      habitHits: habitHits.length,
      refrainHits: refrainHits.length,
      hubHits: hubHits.length,
      gridHits: gridHits.length,
      stem0: Object.fromEntries(stems.map((s) => [s, stemHits[s].length])),
    }),
  )
  if (nCount < 220 || nCount > 420) {
    console.error(`FAIL daylife size: ${nCount} not in [220,420]`)
    process.exit(1)
  }
  if (hubHits.length || gridHits.length) {
    console.error(`FAIL daylife hub×8×12 retired: hubs=${hubHits.length} grid=${gridHits.length}`)
    process.exit(1)
  }
  if (refrainHits.length) {
    console.error(`FAIL daylife refrain0: ${refrainHits.length} «держит Зону каждый день»`)
    process.exit(1)
  }
  const boiler = [
    'Воздух Зоны помнит молотки',
    'В этом жесте — целый кусок сезона',
    'Discord это звучало бы как стенка',
    '— тон ev_',
  ]
  for (const b of boiler) {
    const hits = dl.nodes.filter((n) => (n.text || '').includes(b)).map((n) => n.id)
    if (hits.length) {
      console.error(`FAIL daylife boilerplate «${b}»: ${hits.length} (${hits.slice(0, 3).join(', ')})`)
      process.exit(1)
    }
  }
  if (!okSay || !okChoice) {
    console.error('FAIL daylife ratios')
    process.exit(1)
  }
  if (habitHits.length) {
    console.error(`FAIL daylife habit0: ${habitHits.length}`)
    process.exit(1)
  }
  for (const s of stems) {
    if (stemHits[s].length) {
      console.error(`FAIL daylife stem0: «${s}» still in ${stemHits[s].length} nodes`)
      process.exit(1)
    }
  }
  console.log('check-daylife OK')
}

function checkNox() {
  const ep3 = loadJson(join(storyDir, 'ep3.json'))
  const errors = []
  for (const id of NOX_NODES) {
    const n = ep3.nodes.find((x) => x.id === id)
    if (!n) {
      errors.push(`missing ${id}`)
      continue
    }
    const t = n.text || ''
    for (const tok of NOX_CAPS) {
      if (t.includes(tok)) errors.push(`${id} contains ${tok}`)
    }
  }
  if (errors.length) {
    console.error('FAIL nox:\n' + errors.join('\n'))
    process.exit(1)
  }
  console.log('check-nox OK')
}

function median(nums) {
  const a = [...nums].sort((x, y) => x - y)
  if (!a.length) return 0
  const mid = Math.floor(a.length / 2)
  return a.length % 2 ? a[mid] : (a[mid - 1] + a[mid]) / 2
}

function splitSentences(text) {
  return (text || '')
    .trim()
    .split(/(?<=[.!?…])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 25)
}

function checkCrush() {
  const cast = loadJson(castPath)
  const deepIds = cast.ship1DeepEndingIds || []
  const endings = loadJson(join(storyDir, 'endings.json'))
  const byId = {}
  const crushTextById = {}
  for (const n of endings.nodes) {
    if (n.type === 'end' && n.endingId) {
      byId[n.endingId] = (n.text || '').length
      if (CRUSH_ENDING_IDS.includes(n.endingId)) crushTextById[n.endingId] = n.text || ''
    }
  }
  const deepLens = deepIds.map((id) => byId[id]).filter((n) => typeof n === 'number')
  const crushLens = CRUSH_ENDING_IDS.map((id) => byId[id]).filter((n) => typeof n === 'number')
  const deepMed = median(deepLens)
  const crushMed = median(crushLens)
  const ratio = crushMed / Math.max(deepMed, 1)
  const floor = 0.55 * deepMed
  const short = CRUSH_ENDING_IDS.filter((id) => (byId[id] || 0) < floor)

  const sentToEndings = new Map()
  for (const id of CRUSH_ENDING_IDS) {
    for (const s of splitSentences(crushTextById[id] || '')) {
      if (!sentToEndings.has(s)) sentToEndings.set(s, new Set())
      sentToEndings.get(s).add(id)
    }
  }
  const shared = [...sentToEndings.entries()]
    .filter(([, ids]) => ids.size >= 2)
    .map(([s, ids]) => ({ sentence: s.slice(0, 80), endings: [...ids].sort() }))

  console.log(
    JSON.stringify({
      deepMed,
      crushMed,
      ratio: +ratio.toFixed(4),
      floor: Math.ceil(floor),
      short,
      sharedCross: shared.length,
    }),
  )
  if (ratio < 0.65 || short.length) {
    console.error('FAIL crush length bars')
    process.exit(1)
  }
  if (shared.length) {
    console.error('FAIL crush shared0:\n' + shared.slice(0, 10).map((x) => JSON.stringify(x)).join('\n'))
    process.exit(1)
  }
  console.log('check-crush OK')
}

function parseSceneBg() {
  const src = readFileSync(join(root, 'src/lib/skinUrl.ts'), 'utf8')
  const m = src.match(/export const SCENE_BG[^=]*=\s*\{([^}]+)\}/s)
  if (!m) {
    console.error('FAIL bg-keys: SCENE_BG not found')
    process.exit(1)
  }
  const keys = new Map()
  for (const row of m[1].matchAll(/(\w+)\s*:\s*['"]([^'"]+)['"]/g)) {
    keys.set(row[1], row[2])
  }
  return keys
}

function checkBgKeys() {
  const scene = parseSceneBg()
  const missingDisk = []
  for (const [key, rel] of scene) {
    const abs = join(root, 'public', rel.replace(/^\//, ''))
    if (!existsSync(abs)) missingDisk.push(`${key} → ${rel}`)
  }
  if (missingDisk.length) {
    console.error('FAIL bg-keys missing disk:\n' + missingDisk.join('\n'))
    process.exit(1)
  }
  const unknown = []
  for (const f of storyFiles()) {
    const ch = loadJson(f)
    for (const n of ch.nodes || []) {
      if (!n.bg) continue
      if (!scene.has(n.bg)) unknown.push(`${ch.id || f}:${n.id}:${n.bg}`)
    }
  }
  if (unknown.length) {
    console.error('FAIL bg-keys unknown:\n' + unknown.slice(0, 40).join('\n'))
    process.exit(1)
  }
  console.log(`check-bg-keys OK keys=${scene.size}`)
}

function checkSoftBgm() {
  const src = readFileSync(join(root, 'src/lib/skinUrl.ts'), 'utf8')
  const m = src.match(/export const SCENE_BGM[^=]*=\s*\{([^}]+)\}/s)
  if (!m) {
    console.error('FAIL soft-bgm: SCENE_BGM not found')
    process.exit(1)
  }
  const soft = [...m[1].matchAll(/bgm-soft\.ogg/g)]
  if (soft.length > 2) {
    console.error(`FAIL soft-bgm: count ${soft.length} > 2`)
    process.exit(1)
  }
  console.log(`check-soft-bgm OK count=${soft.length}`)
}

function printHelp() {
  console.log(`assert-polish-metrics.mjs
  --help
  --baseline-write
  --check-topo | --check-pads | --check-daylife | --check-nox | --check-crush | --check-bg-keys | --check-soft-bgm
  --all  (topo+pads+daylife+nox+crush+bg-keys+soft-bgm; default if no check flags after baseline)
`)
}

const args = process.argv.slice(2)
if (args.includes('--help') || args.includes('-h')) {
  printHelp()
  process.exit(0)
}

if (args.includes('--baseline-write')) writeBaseline()

const checks = []
if (args.includes('--check-topo')) checks.push(checkTopo)
if (args.includes('--check-pads')) checks.push(checkPads)
if (args.includes('--check-daylife')) checks.push(checkDaylife)
if (args.includes('--check-nox')) checks.push(checkNox)
if (args.includes('--check-crush')) checks.push(checkCrush)
if (args.includes('--check-bg-keys')) checks.push(checkBgKeys)
if (args.includes('--check-soft-bgm')) checks.push(checkSoftBgm)
if (args.includes('--all') || (checks.length === 0 && !args.includes('--baseline-write'))) {
  checks.length = 0
  checks.push(checkTopo, checkPads, checkDaylife, checkNox, checkCrush, checkBgKeys, checkSoftBgm)
}

for (const fn of checks) fn()
