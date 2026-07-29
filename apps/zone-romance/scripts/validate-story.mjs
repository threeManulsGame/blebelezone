#!/usr/bin/env node
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const cast = JSON.parse(readFileSync(join(root, 'public/data/cast.json'), 'utf8'))
const consent = JSON.parse(readFileSync(join(root, 'public/data/consent.json'), 'utf8'))

const errors = []

const good = cast.characters.find((c) => c.id === 'GoodGameIsGood')
if (!good) errors.push('GoodGameIsGood missing from cast')
if (good?.romanceEligible !== false) errors.push('GoodGameIsGood.romanceEligible must be false')
if (good?.depthTier !== 'ensemble_only') errors.push('Good must be ensemble_only')

const ship1Deep = cast.characters.filter((c) => c.depthTier === 'ship1_deep')
if (ship1Deep.length > cast.ship1DeepMax) {
  errors.push(`ship1_deep count ${ship1Deep.length} > max ${cast.ship1DeepMax}`)
}
if (cast.ship1DeepEndingIds.length > cast.ship1DeepMax) {
  errors.push(`ship1DeepEndingIds length > ship1DeepMax`)
}

const eligible = cast.characters.filter((c) => c.romanceEligible)
if (eligible.length !== 19) {
  errors.push(`Expected 19 romanceEligible, got ${eligible.length}`)
}
for (const id of ['GoodGameIsGood', 'BadChatIsBot', 'Nektor']) {
  const c = cast.characters.find((x) => x.id === id)
  if (!c || c.romanceEligible !== false) {
    errors.push(`${id} must remain romanceEligible false`)
  }
}

for (const c of cast.characters) {
  if (!(c.id in consent.entries)) errors.push(`consent missing for ${c.id}`)
}

function walkJson(dir, out = []) {
  if (!existsSync(dir)) return out
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) walkJson(p, out)
    else if (name.endsWith('.json')) out.push(p)
  }
  return out
}

function wordCount(text) {
  return String(text || '')
    .replace(/\{[^}]+\}/g, ' ')
    .split(/\s+/)
    .filter(Boolean).length
}

const storyFiles = walkJson(join(root, 'public/story')).filter((f) => !f.includes('/deferred/'))
const endingIds = new Set()
const flagsSet = new Set()
const flagsRead = new Set()
const EP_MIN = {
  ep1: 2800,
  ep2: 2800,
  ep3: 2800,
  ep4: 2800,
  ep5: 2800,
  ep_zone: 3300,
  ep_chaos: 1600,
  ep_daylife: 3180,
}

const deepIds = new Set(ship1Deep.map((c) => c.id))
const deferredIds = new Set(
  cast.characters.filter((c) => c.depthTier === 'deferred_deep').map((c) => c.id),
)
const wordsByCast = Object.fromEntries(eligible.map((c) => [c.id, 0]))

for (const file of storyFiles) {
  const ch = JSON.parse(readFileSync(file, 'utf8'))
  const rel = file.slice(root.length + 1)
  if (!ch.id || !ch.start || !Array.isArray(ch.nodes)) {
    errors.push(`${rel}: invalid chapter shape`)
    continue
  }
  const ids = new Set(ch.nodes.map((n) => n.id))
  if (!ids.has(ch.start)) errors.push(`${rel}: start node missing`)

  let chapterWords = 0
  const noteSet = (effects) => {
    if (!effects) return
    if (effects.setFlag) {
      for (const k of Object.keys(effects.setFlag)) flagsSet.add(k)
    }
    if (effects.romanceToward && effects.romanceToward !== 'GoodGameIsGood') {
      flagsSet.add(`route_${effects.romanceToward}`)
    }
  }
  const noteRead = (req) => {
    if (!req) return
    for (const k of Object.keys(req)) flagsRead.add(k)
  }

  for (const n of ch.nodes) {
    if (n.type === 'end' && n.endingId) endingIds.add(n.endingId)
    if (n.type === 'say' || n.type === 'setFlag' || n.type === 'jump') {
      if (n.next && !ids.has(n.next)) errors.push(`${rel}: dangling next ${n.next}`)
    }
    if (n.type === 'branch') {
      if (!n.else || !ids.has(n.else)) errors.push(`${rel}: branch ${n.id} missing else`)
      for (const c of n.cases || []) {
        if (!ids.has(c.next)) errors.push(`${rel}: branch case dangling ${c.next}`)
        noteRead(c.when)
        if (c.whenLowest) flagsSet.add('departed_id')
      }
    }
    if (n.type === 'say' && typeof n.text === 'string') {
      chapterWords += wordCount(n.text)
      if (n.speaker && wordsByCast[n.speaker] != null) {
        wordsByCast[n.speaker] += wordCount(n.text)
      }
    }
    if (n.type === 'choice' && typeof n.text === 'string') chapterWords += wordCount(n.text)
    if (n.type === 'end' && typeof n.text === 'string' && ch.id === 'endings') {
      // endings counted separately
      if (n.endingId && n.endingId.startsWith('ending_')) {
        const castId = Object.entries({
          ending_marta: 'MartaDera',
          ending_lozhka: 'lozhka',
          ending_crackenfog: 'Crackenfog',
          ending_noxikly: 'Noxikly',
          ending_nektor: 'NE_nektor',
          ending_salt: 'GrusianSalt',
          ending_vasikir: 'vasikir',
          ending_apollon: 'Apollon_Grief',
          ending_wulfus: 'Wulfus',
          ending_catanser: 'Catanser',
          ending_kapial: 'Kapial',
          ending_mel: 'Mel',
          ending_more: 'Ayumi_Mori',
          ending_maysi: 'DoctorMaysi',
          ending_segik: 'segik',
          ending_trepang: 'Trepang',
          ending_rybak: 'RusskiRibak389',
          ending_oniscidea: 'Oniscidea',
          ending_tz055: 'Tz055',
        }).find(([eid]) => eid === n.endingId)?.[1]
        if (castId && wordsByCast[castId] != null) wordsByCast[castId] += wordCount(n.text)
      }
    }

    const banGoodAffection = (effects, where) => {
      if (!effects) return
      if (effects.romanceToward === 'GoodGameIsGood') {
        errors.push(`${rel}: romanceToward Good forbidden (${where})`)
      }
      if (effects.addAffection?.GoodGameIsGood != null) {
        errors.push(`${rel}: addAffection.GoodGameIsGood forbidden (${where})`)
      }
      noteSet(effects)
    }
    if (n.type === 'choice') {
      for (const o of n.options || []) {
        if (!ids.has(o.next)) errors.push(`${rel}: dangling choice next ${o.next}`)
        banGoodAffection(o.effects, 'choice')
        noteRead(o.requireFlags)
        if (typeof o.text === 'string') chapterWords += wordCount(o.text)
      }
    }
    if (n.type === 'setFlag') banGoodAffection(n.effects, 'node')
  }

  if (EP_MIN[ch.id] && chapterWords < EP_MIN[ch.id]) {
    errors.push(`${rel}: word count ${chapterWords} < ${EP_MIN[ch.id]}`)
  }
}

// Dead flags: set but never read (allow route_* and engine-consumed flags)
const INTERNAL_OK = new Set([
  'completed',
  'departed_id',
  'friend_path',
  'romance_lock',
])
for (const f of flagsSet) {
  if (INTERNAL_OK.has(f)) continue
  if (f.startsWith('route_')) continue
  if (!flagsRead.has(f)) errors.push(`dead flag set but never read: ${f}`)
}

const ship1DeepEnds = [...endingIds].filter((id) => cast.ship1DeepEndingIds.includes(id))
if (ship1DeepEnds.length > cast.ship1DeepMax) {
  errors.push(`Too many ship-1 deep endings present: ${ship1DeepEnds.join(',')}`)
}

const ENDING_MIN_CHARS = 320
const endingsChapterPath = storyFiles.find(
  (f) => f.endsWith(`${join('story', 'endings.json')}`) || f.endsWith('/story/endings.json'),
)
if (!endingsChapterPath) {
  errors.push('public/story/endings.json missing')
} else {
  const endingsCh = JSON.parse(readFileSync(endingsChapterPath, 'utf8'))
  if (endingsCh.id !== 'endings') {
    errors.push(`endings chapter id must be "endings", got ${endingsCh.id}`)
  }
  for (const n of endingsCh.nodes || []) {
    if (n.type !== 'end') continue
    const raw = typeof n.text === 'string' ? n.text : ''
    const normalized = raw.replace(/[\u200B-\u200D\uFEFF]/g, '').trim()
    if (normalized.length < ENDING_MIN_CHARS) {
      errors.push(
        `endings/${n.id}: text length ${normalized.length} < ${ENDING_MIN_CHARS} (after trim/ZWSP strip)`,
      )
    }
    if (normalized && !/\p{Script=Cyrillic}/u.test(normalized)) {
      errors.push(`endings/${n.id}: expected Cyrillic in player-facing ending text`)
    }
  }
}

for (const id of deepIds) {
  if ((wordsByCast[id] || 0) < 900) {
    errors.push(`deep route ${id}: total words ${wordsByCast[id] || 0} < 900`)
  }
}
for (const id of deferredIds) {
  if ((wordsByCast[id] || 0) < 350) {
    errors.push(`deferred route ${id}: total words ${wordsByCast[id] || 0} < 350`)
  }
}

if (errors.length) {
  console.error('validate:story FAILED')
  for (const e of errors) console.error(' -', e)
  process.exit(1)
}
console.log('validate:story OK', storyFiles.length, 'chapters')
