import { SAVE_KEY, SAVE_VERSION } from '../story/schema'
import type { PlayerGender } from '../story/schema'
import type { GameState } from '../engine/interpreter'

export interface SavePayload {
  version: number
  state: GameState
  muted: boolean
  volume: number
  ageGate: boolean
  playerGender: PlayerGender
}

function migrate(raw: Record<string, unknown>): SavePayload | null {
  const state = raw.state as GameState | undefined
  if (!state?.nodeId) return null
  const version = typeof raw.version === 'number' ? raw.version : 0
  if (version > SAVE_VERSION) return null
  const gender =
    raw.playerGender === 'm' || raw.playerGender === 'f' || raw.playerGender === 'n'
      ? raw.playerGender
      : state.playerGender === 'm' || state.playerGender === 'f' || state.playerGender === 'n'
        ? state.playerGender
        : ('n' as PlayerGender)
  return {
    version: SAVE_VERSION,
    state: { ...state, playerGender: gender },
    muted: Boolean(raw.muted),
    volume: typeof raw.volume === 'number' && Number.isFinite(raw.volume) ? raw.volume : 0.45,
    ageGate: Boolean(raw.ageGate),
    playerGender: gender,
  }
}

export function saveGame(payload: Omit<SavePayload, 'version'>): void {
  const data: SavePayload = { version: SAVE_VERSION, ...payload }
  localStorage.setItem(SAVE_KEY, JSON.stringify(data))
}

export function loadGame(): SavePayload | null {
  const raw = localStorage.getItem(SAVE_KEY)
  if (!raw) return null
  try {
    const data = JSON.parse(raw) as Record<string, unknown>
    return migrate(data)
  } catch {
    return null
  }
}

export function clearSave(): void {
  localStorage.removeItem(SAVE_KEY)
}
