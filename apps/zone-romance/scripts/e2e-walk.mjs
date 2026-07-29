#!/usr/bin/env node
/**
 * Full graph walk: all choice options + branch cases; romanceToward no longer +1.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const GOOD = 'GoodGameIsGood'
const ROUTE_THRESHOLD = 8

const ROMANCE_ENDING_BY_CAST = {
  MartaDera: 'ending_marta',
  lozhka: 'ending_lozhka',
  Crackenfog: 'ending_crackenfog',
  Noxikly: 'ending_noxikly',
  NE_nektor: 'ending_nektor',
  GrusianSalt: 'ending_salt',
  vasikir: 'ending_vasikir',
  Apollon_Grief: 'ending_apollon',
  Wulfus: 'ending_wulfus',
  Catanser: 'ending_catanser',
  Kapial: 'ending_kapial',
  Mel: 'ending_mel',
  Ayumi_Mori: 'ending_more',
  DoctorMaysi: 'ending_maysi',
  segik: 'ending_segik',
  Trepang: 'ending_trepang',
  RusskiRibak389: 'ending_rybak',
  Oniscidea: 'ending_oniscidea',
  Tz055: 'ending_tz055',
}

function loadChapter(id) {
  return JSON.parse(readFileSync(join(root, 'public/story', `${id}.json`), 'utf8'))
}

function getNode(ch, id) {
  return ch.nodes.find((n) => n.id === id)
}

function applyEffects(state, effects) {
  if (!effects) return state
  if (effects.romanceToward === GOOD) {
    const flags = { ...state.flags, ...(effects.setFlag || {}) }
    const affection = { ...state.affection }
    if (effects.addAffection) {
      for (const [id, delta] of Object.entries(effects.addAffection)) {
        if (id === GOOD) continue
        affection[id] = (affection[id] || 0) + delta
      }
    }
    return { ...state, flags, affection }
  }
  const flags = { ...state.flags, ...(effects.setFlag || {}) }
  const affection = { ...state.affection }
  if (effects.addAffection) {
    for (const [id, delta] of Object.entries(effects.addAffection)) {
      if (id === GOOD) continue
      affection[id] = (affection[id] || 0) + delta
    }
  }
  if (effects.romanceToward && effects.romanceToward !== GOOD) {
    flags[`route_${effects.romanceToward}`] = true
  }
  return { ...state, flags, affection }
}

function lowestAffection(affection) {
  const ids = Object.keys(ROMANCE_ENDING_BY_CAST)
  return [...ids].sort((a, b) => {
    const va = affection[a] || 0
    const vb = affection[b] || 0
    if (va !== vb) return va - vb
    return a.localeCompare(b)
  })[0]
}

function flagsMatch(flags, when) {
  if (!when) return true
  for (const [k, v] of Object.entries(when)) {
    if (flags[k] !== v) return false
  }
  return true
}

function applyBranch(state, node) {
  const lowest = lowestAffection(state.affection)
  for (const c of node.cases || []) {
    if (c.whenLowest) {
      if (lowest === c.whenLowest && flagsMatch(state.flags, c.when)) {
        return { ...state, flags: { ...state.flags, departed_id: lowest }, nodeId: c.next }
      }
      continue
    }
    if (flagsMatch(state.flags, c.when)) return { ...state, nodeId: c.next }
  }
  return { ...state, nodeId: node.else }
}

function optionOpen(state, opt) {
  if (!opt.requireFlags) return true
  for (const [k, v] of Object.entries(opt.requireFlags)) {
    if (state.flags[k] !== v) return false
  }
  return true
}

/** BFS over all reachable nodes across episodes */
function explore() {
  const order = ['ep1', 'ep2', 'ep_zone', 'ep_voices', 'ep_chaos', 'ep_daylife', 'ep3', 'ep4', 'ep5']
  const chapters = Object.fromEntries(order.map((id) => [id, loadChapter(id)]))
  const queue = [
    {
      episodeId: 'ep1',
      nodeId: chapters.ep1.start,
      flags: {},
      affection: {},
    },
  ]
  const seen = new Set()
  const reachedEnds = new Set()
  let steps = 0

  while (queue.length && steps++ < 200000) {
    const state = queue.pop()
    const coarse = `${state.episodeId}|${state.nodeId}|${Object.keys(state.flags).sort().join(',')}|${Object.entries(state.affection).map(([k,v])=>k+':'+v).sort().join(',')}`
    if (seen.has(coarse)) continue
    seen.add(coarse)

    const ch = chapters[state.episodeId]
    const node = getNode(ch, state.nodeId)
    if (!node) throw new Error(`missing ${state.episodeId}:${state.nodeId}`)

    if (node.type === 'end') {
      if (node.endingId === 'episode_gate') {
        const idx = order.indexOf(state.episodeId)
        if (idx < order.length - 1) {
          const nextId = order[idx + 1]
          queue.push({
            ...state,
            episodeId: nextId,
            nodeId: chapters[nextId].start,
          })
        } else {
          reachedEnds.add('__finale_gate__')
        }
      } else {
        reachedEnds.add(node.endingId || node.id)
      }
      continue
    }
    if (node.type === 'say') {
      queue.push({ ...state, nodeId: node.next })
      continue
    }
    if (node.type === 'setFlag') {
      const s = applyEffects(state, node.effects)
      queue.push({ ...s, nodeId: node.next })
      continue
    }
    if (node.type === 'jump') {
      queue.push({ ...state, nodeId: node.next })
      continue
    }
    if (node.type === 'branch') {
      queue.push(applyBranch(state, node))
      continue
    }
    if (node.type === 'choice') {
      let any = false
      for (const opt of node.options) {
        if (!optionOpen(state, opt)) continue
        any = true
        const s = applyEffects(state, opt.effects)
        queue.push({ ...s, nodeId: opt.next })
      }
      if (!any) throw new Error(`${state.episodeId}:${node.id} no open options`)
      continue
    }
    throw new Error(`unknown type ${node.type}`)
  }

  return { seen: seen.size, reachedEnds }
}

function pickDeepEnding(affection, flags) {
  if (flags.friend_path === true) return 'ending_friend'
  const scores = Object.entries(ROMANCE_ENDING_BY_CAST).map(([key, id]) => ({
    id,
    key,
    v: affection[key] || 0,
  }))
  scores.sort((a, b) => (b.v !== a.v ? b.v - a.v : a.key.localeCompare(b.key)))
  if (!scores.length || scores[0].v < ROUTE_THRESHOLD) return 'ending_friend'
  return scores[0].id
}

// Smoke path: first open option each time
function smokeWalk() {
  const order = ['ep1', 'ep2', 'ep_zone', 'ep_voices', 'ep_chaos', 'ep_daylife', 'ep3', 'ep4', 'ep5']
  let state = { episodeId: 'ep1', nodeId: '', flags: {}, affection: {} }
  for (const id of order) {
    const ch = loadChapter(id)
    state = { ...state, episodeId: id, nodeId: ch.start }
    let guard = 0
    while (guard++ < 800) {
      const node = getNode(ch, state.nodeId)
      if (!node) throw new Error(`smoke missing ${id}:${state.nodeId}`)
      if (node.type === 'end') {
        if (node.endingId === 'episode_gate') break
        return state
      }
      if (node.type === 'say') {
        state = { ...state, nodeId: node.next }
        continue
      }
      if (node.type === 'setFlag') {
        state = { ...applyEffects(state, node.effects), nodeId: node.next }
        continue
      }
      if (node.type === 'jump') {
        state = { ...state, nodeId: node.next }
        continue
      }
      if (node.type === 'branch') {
        state = applyBranch(state, node)
        continue
      }
      if (node.type === 'choice') {
        const opt = node.options.find((o) => optionOpen(state, o))
        if (!opt) throw new Error(`smoke no option ${id}:${node.id}`)
        state = { ...applyEffects(state, opt.effects), nodeId: opt.next }
        continue
      }
    }
  }
  return state
}

const smoke = smokeWalk()
if (smoke.affection[GOOD]) {
  console.error('e2e-walk FAILED: Good affection', smoke.affection[GOOD])
  process.exit(1)
}

const { seen, reachedEnds } = explore()
const endings = loadChapter('endings')
const endNodes = endings.nodes.filter((n) => n.type === 'end')
if (endNodes.length < 20) {
  console.error('e2e-walk FAILED: expected ≥20 endings, got', endNodes.length)
  process.exit(1)
}

const endIds = new Set(endNodes.map((n) => n.id))
for (const [castId, eid] of Object.entries(ROMANCE_ENDING_BY_CAST)) {
  if (!endIds.has(eid)) {
    console.error('e2e-walk FAILED: missing ending for', castId, eid)
    process.exit(1)
  }
}
if (!endIds.has('ending_friend')) {
  console.error('e2e-walk FAILED: missing ending_friend')
  process.exit(1)
}

// Prove each romance ending is pickable with enough affection
for (const [castId, eid] of Object.entries(ROMANCE_ENDING_BY_CAST)) {
  const aff = { [castId]: ROUTE_THRESHOLD }
  if (pickDeepEnding(aff, {}) !== eid) {
    console.error('e2e-walk FAILED: pickDeepEnding mismatch', castId, eid)
    process.exit(1)
  }
}

console.log(
  'e2e-walk OK',
  JSON.stringify({
    smokeAffection: Object.keys(smoke.affection).length,
    exploredStates: seen,
    gateReached: reachedEnds.has('__finale_gate__'),
    endings: endNodes.length,
  }),
)
