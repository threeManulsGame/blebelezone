import type { BranchNode, Chapter, Effect, StoryNode } from '../story/schema'
import { GOOD_ID, ROUTE_THRESHOLD } from '../story/schema'
import type { PlayerGender } from '../story/schema'
import { pickDeepEnding, ROMANCE_ENDING_BY_CAST } from './romanceEndings'

export interface GameState {
  episodeId: string
  nodeId: string
  flags: Record<string, boolean | number | string>
  affection: Record<string, number>
  nickname: string
  playerGender?: PlayerGender
}

export function applyEffects(state: GameState, effects?: Effect): GameState {
  if (!effects) return state
  if (effects.romanceToward === GOOD_ID) {
    // Hard reject — mentor only; also strip Good affection
    const flags = { ...state.flags, ...(effects.setFlag || {}) }
    const affection = { ...state.affection }
    if (effects.addAffection) {
      for (const [id, delta] of Object.entries(effects.addAffection)) {
        if (id === GOOD_ID) continue
        affection[id] = (affection[id] || 0) + delta
      }
    }
    return { ...state, flags, affection }
  }
  const flags = { ...state.flags, ...(effects.setFlag || {}) }
  const affection = { ...state.affection }
  if (effects.addAffection) {
    for (const [id, delta] of Object.entries(effects.addAffection)) {
      if (id === GOOD_ID) continue
      affection[id] = (affection[id] || 0) + delta
    }
  }
  // romanceToward only marks route direction — no automatic +1
  if (effects.romanceToward && effects.romanceToward !== GOOD_ID) {
    flags[`route_${effects.romanceToward}`] = true
  }
  return { ...state, flags, affection }
}

export function getNode(chapter: Chapter, nodeId: string): StoryNode | undefined {
  return chapter.nodes.find((n) => n.id === nodeId)
}

export function advanceSay(state: GameState, chapter: Chapter): GameState {
  const node = getNode(chapter, state.nodeId)
  if (!node || node.type !== 'say') return state
  return { ...state, nodeId: node.next }
}

export function applySetFlag(state: GameState, chapter: Chapter): GameState {
  const node = getNode(chapter, state.nodeId)
  if (!node || node.type !== 'setFlag') return state
  const next = applyEffects(state, node.effects)
  return { ...next, nodeId: node.next }
}

export function applyJump(state: GameState, chapter: Chapter): GameState {
  const node = getNode(chapter, state.nodeId)
  if (!node || node.type !== 'jump') return state
  return { ...state, nodeId: node.next }
}

/** Romance-eligible cast ids from ROMANCE_ENDING_BY_CAST keys. */
export function romanceEligibleIds(): string[] {
  return Object.keys(ROMANCE_ENDING_BY_CAST)
}

/**
 * Deterministic lowest-affection pick: lowest score, then alphabetical id.
 * Missing affection counts as 0.
 */
export function lowestAffectionCast(
  affection: Record<string, number>,
  eligibleIds: string[] = romanceEligibleIds(),
): string | null {
  if (!eligibleIds.length) return null
  const ranked = [...eligibleIds].sort((a, b) => {
    const va = affection[a] || 0
    const vb = affection[b] || 0
    if (va !== vb) return va - vb
    return a.localeCompare(b)
  })
  return ranked[0] ?? null
}

function flagsMatch(
  flags: Record<string, boolean | number | string>,
  when?: Record<string, boolean | number | string>,
): boolean {
  if (!when) return true
  for (const [k, v] of Object.entries(when)) {
    if (flags[k] !== v) return false
  }
  return true
}

export function applyBranch(state: GameState, chapter: Chapter): GameState {
  const node = getNode(chapter, state.nodeId)
  if (!node || node.type !== 'branch') return state
  const branch = node as BranchNode
  const lowest = lowestAffectionCast(state.affection)
  for (const c of branch.cases) {
    if (c.whenLowest) {
      // whenLowest value is the cast id that must equal current lowest
      if (lowest === c.whenLowest && flagsMatch(state.flags, c.when)) {
        return {
          ...state,
          flags: { ...state.flags, departed_id: lowest },
          nodeId: c.next,
        }
      }
      continue
    }
    if (flagsMatch(state.flags, c.when)) {
      return { ...state, nodeId: c.next }
    }
  }
  return { ...state, nodeId: branch.else }
}

export function chooseOption(
  state: GameState,
  chapter: Chapter,
  optionIndex: number,
): GameState {
  const node = getNode(chapter, state.nodeId)
  if (!node || node.type !== 'choice') return state
  const opt = node.options[optionIndex]
  if (!opt) return state
  if (opt.requireFlags) {
    for (const [k, v] of Object.entries(opt.requireFlags)) {
      if (state.flags[k] !== v) return state
    }
  }
  const next = applyEffects(state, opt.effects)
  return { ...next, nodeId: opt.next }
}

export function optionIsLocked(
  state: GameState,
  requireFlags?: Record<string, boolean | number | string>,
): boolean {
  if (!requireFlags) return false
  for (const [k, v] of Object.entries(requireFlags)) {
    if (state.flags[k] !== v) return true
  }
  return false
}

/**
 * Gender tokens: `{g:male|female|neutral}`
 * Unknown / missing gender → neutral (3rd) form, or 1st if only two parts.
 */
export function interpolate(
  text: string,
  nickname: string,
  gender: PlayerGender = 'n',
): string {
  let out = text.replaceAll('{nick}', nickname || 'Новичок')
  out = out.replace(/\{g:([^|}]*)\|([^|}]*)(?:\|([^}]*))?\}/g, (_m, m, f, n) => {
    if (gender === 'm') return m
    if (gender === 'f') return f
    return n ?? m
  })
  return out
}

export { pickDeepEnding, ROMANCE_ENDING_BY_CAST, ROUTE_THRESHOLD }
