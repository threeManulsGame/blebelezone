import { describe, expect, it, beforeEach } from 'vitest'
import { saveGame, loadGame, clearSave } from './localSave'

const mem = new Map<string, string>()
const localStorageMock = {
  getItem: (k: string) => (mem.has(k) ? mem.get(k)! : null),
  setItem: (k: string, v: string) => {
    mem.set(k, v)
  },
  removeItem: (k: string) => {
    mem.delete(k)
  },
}

Object.defineProperty(globalThis, 'localStorage', {
  value: localStorageMock,
  configurable: true,
})

describe('localSave', () => {
  beforeEach(() => {
    mem.clear()
  })

  it('round-trips state', () => {
    saveGame({
      state: {
        episodeId: 'ep1',
        nodeId: 'n2',
        flags: { met_good: true },
        affection: { MartaDera: 3 },
        nickname: 'Алекс',
        playerGender: 'f',
      },
      muted: true,
      volume: 0.4,
      ageGate: true,
      playerGender: 'f',
    })
    const loaded = loadGame()
    expect(loaded?.state.nickname).toBe('Алекс')
    expect(loaded?.state.nodeId).toBe('n2')
    expect(loaded?.muted).toBe(true)
    expect(loaded?.playerGender).toBe('f')
    expect(loaded && 'dialogueLog' in loaded).toBe(false)
    clearSave()
    expect(loadGame()).toBeNull()
  })

  it('migrates v1 saves to gender n', () => {
    localStorage.setItem(
      'zone-romance-save-v1',
      JSON.stringify({
        version: 1,
        state: {
          episodeId: 'ep1',
          nodeId: 'n2',
          flags: {},
          affection: {},
          nickname: 'Старый',
        },
        muted: false,
        volume: 0.5,
        ageGate: true,
      }),
    )
    const loaded = loadGame()
    expect(loaded?.playerGender).toBe('n')
    expect(loaded?.version).toBe(2)
  })
})
