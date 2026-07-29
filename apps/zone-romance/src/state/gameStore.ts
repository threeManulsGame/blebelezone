import { create } from 'zustand'
import type { Chapter, CastFile, PlayerGender } from '../story/schema'
import { resolveBgm, type ConsentStatus } from '../lib/skinUrl'
import {
  advanceSay,
  applyBranch,
  applyJump,
  applySetFlag,
  chooseOption,
  getNode,
  interpolate,
  pickDeepEnding,
  type GameState,
} from '../engine/interpreter'
import { clearSave, loadGame, saveGame } from '../save/localSave'
import { playBgm, setMuted, stopBgm, unlockAudio, getPendingBgm, clearPendingBgm } from '../audio/howlerBus'
import { preloadGameAssets } from '../lib/preload'

export type Screen = 'title' | 'nick' | 'play' | 'ending' | 'credits'

export type DialogueLogLine = { speaker: string; text: string }

const DIALOGUE_LOG_MAX = 120

interface Store {
  screen: Screen
  nickname: string
  playerGender: PlayerGender
  ageGate: boolean
  muted: boolean
  volume: number
  state: GameState
  chapter: Chapter | null
  cast: CastFile | null
  consent: Record<string, ConsentStatus>
  endingText: string
  endingId: string
  currentBgm?: string
  assetsReady: boolean
  dataReady: boolean
  loadError: string | null
  epFlash: string | null
  hasSave: boolean
  /** Ephemeral scrollback — never nested in GameState / SavePayload */
  dialogueLog: DialogueLogLine[]
  setScreen: (s: Screen) => void
  setNickname: (n: string) => void
  setPlayerGender: (g: PlayerGender) => void
  acceptAge: () => void
  toggleMute: () => void
  setVolume: (v: number) => void
  loadData: () => Promise<void>
  startNew: () => Promise<void>
  continueGame: () => Promise<void>
  persist: () => void
  tickAuto: () => void
  choose: (i: number) => void
  goNextEpisode: () => Promise<void>
  resolveEnding: () => Promise<void>
  refreshHasSave: () => void
  pushDialogueLog: (line: DialogueLogLine) => void
  clearDialogueLog: () => void
}

const emptyState = (nick: string, gender: PlayerGender = 'n'): GameState => ({
  episodeId: 'ep1',
  nodeId: 'start',
  flags: {},
  affection: {},
  nickname: nick,
  playerGender: gender,
})

let loadPromise: Promise<void> | null = null
let epFlashTimer: number | null = null

async function fetchChapter(id: string): Promise<Chapter> {
  const res = await fetch(`/story/${id}.json`)
  if (!res.ok) throw new Error(`Missing chapter ${id}`)
  return res.json()
}

function clearEpFlashTimer(): void {
  if (epFlashTimer != null && typeof window !== 'undefined') {
    window.clearTimeout(epFlashTimer)
    epFlashTimer = null
  }
}

function autoAdvance(get: () => Store, set: (p: Partial<Store>) => void): void {
  const { chapter, state } = get()
  if (!chapter) return
  let s = state
  let node = getNode(chapter, s.nodeId)
  let guard = 0
  while (
    node &&
    (node.type === 'setFlag' || node.type === 'jump' || node.type === 'branch') &&
    guard++ < 100
  ) {
    if (node.type === 'setFlag') s = applySetFlag(s, chapter)
    else if (node.type === 'jump') s = applyJump(s, chapter)
    else s = applyBranch(s, chapter)
    node = getNode(chapter, s.nodeId)
  }
  if (s !== state) set({ state: s })
  if (node && 'bgm' in node && node.bgm) {
    const st = get()
    const src = resolveBgm(node.bgm)
    set({ currentBgm: src })
    playBgm(src, { muted: st.muted, volume: st.volume })
  }
}

function interp(text: string, get: () => Store): string {
  const s = get()
  return interpolate(text, s.nickname || s.state.nickname, s.playerGender || s.state.playerGender || 'n')
}

export const useGameStore = create<Store>((set, get) => ({
  screen: 'title',
  nickname: '',
  playerGender: 'n',
  ageGate: false,
  muted: false,
  volume: 0.45,
  state: emptyState(''),
  chapter: null,
  cast: null,
  consent: {},
  endingText: '',
  endingId: '',
  currentBgm: undefined,
  assetsReady: false,
  dataReady: false,
  loadError: null,
  epFlash: null,
  hasSave: typeof localStorage !== 'undefined' ? !!loadGame() : false,
  dialogueLog: [],

  setScreen: (screen) => set({ screen }),
  setNickname: (nickname) => set({ nickname }),
  setPlayerGender: (playerGender) => set({ playerGender }),
  acceptAge: () => set({ ageGate: true, screen: 'nick' }), // kept for old saves / API compat
  refreshHasSave: () => set({ hasSave: !!loadGame() }),
  clearDialogueLog: () => set({ dialogueLog: [] }),
  pushDialogueLog: (line) => {
    const text = line.text.trim()
    if (!text) return
    const prev = get().dialogueLog
    const last = prev[prev.length - 1]
    if (last && last.speaker === line.speaker && last.text === text) return
    const next = [...prev, { speaker: line.speaker, text }]
    set({ dialogueLog: next.length > DIALOGUE_LOG_MAX ? next.slice(-DIALOGUE_LOG_MAX) : next })
  },
  toggleMute: () => {
    const muted = !get().muted
    set({ muted })
    setMuted(muted, get().volume, get().currentBgm)
    get().persist()
  },
  setVolume: (volume) => {
    const v = Math.max(0, Math.min(1, volume))
    const muted = v <= 0.001 ? true : false
    set({ volume: v, muted })
    playBgm(get().currentBgm, { muted, volume: v })
    get().persist()
  },

  loadData: async () => {
    if (get().dataReady) return
    if (loadPromise) return loadPromise
    loadPromise = (async () => {
      try {
        const [cast, consentFile] = await Promise.all([
          fetch('/data/cast.json').then((r) => {
            if (!r.ok) throw new Error('cast.json')
            return r.json()
          }),
          fetch('/data/consent.json').then((r) => {
            if (!r.ok) throw new Error('consent.json')
            return r.json()
          }),
        ])
        set({ cast, consent: consentFile.entries, dataReady: true, loadError: null })
        void preloadGameAssets().then(() => set({ assetsReady: true }))
      } catch (e) {
        loadPromise = null
        set({
          loadError: e instanceof Error ? e.message : 'Ошибка загрузки',
          dataReady: false,
        })
        throw e
      }
    })()
    return loadPromise
  },

  startNew: async () => {
    unlockAudio()
    const pending = getPendingBgm()
    if (pending) {
      playBgm(pending, { muted: get().muted, volume: get().volume })
      clearPendingBgm()
    }
    clearSave()
    set({ hasSave: false, dialogueLog: [] })
    await get().loadData()
    if (!get().cast) {
      set({ screen: 'title', loadError: 'Данные персонажей не загрузились' })
      return
    }
    const nick = get().nickname.trim() || 'Новичок'
    const gender = get().playerGender
    try {
      const chapter = await fetchChapter('ep1')
      set({
        nickname: nick,
        ageGate: true,
        state: { ...emptyState(nick, gender), nodeId: chapter.start, episodeId: 'ep1' },
        chapter,
        screen: 'play',
        dialogueLog: [],
      })
      autoAdvance(get, set)
      get().persist()
      set({ hasSave: true })
    } catch {
      set({
        screen: 'title',
        loadError: 'Не удалось загрузить первую главу. Проверь сеть и обнови страницу.',
      })
    }
  },

  continueGame: async () => {
    unlockAudio()
    await get().loadData()
    if (!get().cast) {
      set({ loadError: 'Данные персонажей не загрузились' })
      return
    }
    const saved = loadGame()
    if (!saved) return
    try {
      const chapter = await fetchChapter(saved.state.episodeId)
      const volRaw =
        typeof saved.volume === 'number' && Number.isFinite(saved.volume) ? saved.volume : 0.45
      const volume = Math.max(0, Math.min(1, volRaw))
      const muted = saved.muted || volume <= 0.001
      const gender = saved.playerGender || saved.state.playerGender || 'n'
      set({
        nickname: saved.state.nickname,
        playerGender: gender,
        ageGate: saved.ageGate,
        muted,
        volume,
        state: { ...saved.state, playerGender: gender },
        chapter,
        screen: 'play',
        hasSave: true,
        dialogueLog: [],
      })
      autoAdvance(get, set)
      const pending = getPendingBgm()
      if (pending) {
        playBgm(pending, { muted, volume })
        clearPendingBgm()
      }
    } catch {
      set({
        screen: 'title',
        loadError: 'Сохранение есть, но глава не загрузилась. Обнови страницу или начни заново.',
      })
    }
  },

  persist: () => {
    const s = get()
    // Explicit allowlist — dialogueLog must never enter SavePayload
    saveGame({
      state: { ...s.state, playerGender: s.playerGender },
      muted: s.muted,
      volume: s.volume,
      ageGate: s.ageGate,
      playerGender: s.playerGender,
    })
    set({ hasSave: true })
  },

  tickAuto: () => autoAdvance(get, set),

  choose: (i) => {
    unlockAudio()
    const { chapter, state } = get()
    if (!chapter) return
    const next = chooseOption(state, chapter, i)
    set({ state: next })
    autoAdvance(get, set)
    handleEndNode()
  },

  goNextEpisode: async () => {
    const order = ['ep1', 'ep2', 'ep_zone', 'ep_voices', 'ep_chaos', 'ep_daylife', 'ep3', 'ep4', 'ep5']
    const titles: Record<string, string> = {
      ep_daylife: 'Обычный день Зоны',
      ep2: 'Склад Зоны и площадь миров',
      ep_voices: 'Голоса Зоны',
      ep_zone: 'Маршрут памяти',
      ep_chaos: 'Ночь хаоса',
      ep3: 'Бездна снаружи',
      ep4: 'Внутри Бездны',
      ep5: 'Сердце Бездны',
    }
    const cur = get().state.episodeId
    const idx = order.indexOf(cur)
    if (idx < 0 || idx >= order.length - 1) {
      await get().resolveEnding()
      return
    }
    const nextId = order[idx + 1]
    clearEpFlashTimer()
    set({ epFlash: titles[nextId] || nextId })
    if (typeof window !== 'undefined') {
      epFlashTimer = window.setTimeout(() => {
        set({ epFlash: null })
        epFlashTimer = null
      }, 1400)
    }
    try {
      const chapter = await fetchChapter(nextId)
      set({
        chapter,
        state: {
          ...get().state,
          episodeId: nextId,
          nodeId: chapter.start,
        },
        screen: 'play',
      })
      autoAdvance(get, set)
      get().persist()
    } catch (err) {
      console.error(err)
      clearEpFlashTimer()
      set({
        screen: 'ending',
        endingId: 'error',
        endingText: `Не удалось загрузить следующую главу. Обнови страницу.`,
        epFlash: null,
      })
    }
  },

  resolveEnding: async () => {
    const endingId = pickDeepEnding(get().state.affection, get().state.flags)
    try {
      const chapter = await fetchChapter('endings')
      const node = chapter.nodes.find((n) => n.type === 'end' && n.endingId === endingId)
      const text =
        node && node.type === 'end'
          ? interp(node.text, get)
          : 'История Зоны продолжается…'
      stopBgm()
      clearSave()
      set({
        endingId,
        endingText: text,
        screen: 'ending',
        hasSave: false,
        state: {
          ...get().state,
          flags: { ...get().state.flags, completed: true },
        },
      })
    } catch {
      clearSave()
      set({
        endingId,
        endingText: interp(
          '{nick}, туман рассеялся. Спасибо, что {g:был|была|был(а)} с Зоной.',
          get,
        ),
        screen: 'ending',
        hasSave: false,
      })
    }
  },
}))

function handleEndNode(): void {
  const { chapter, state } = useGameStore.getState()
  if (!chapter) return
  const node = getNode(chapter, state.nodeId)
  if (!node || node.type !== 'end') {
    useGameStore.getState().persist()
    return
  }
  if (node.endingId === 'episode_gate') {
    void useGameStore.getState().goNextEpisode()
    return
  }
  void useGameStore.getState().resolveEnding()
}

export function advanceDialogue(): void {
  const store = useGameStore.getState()
  const { chapter, state } = store
  if (!chapter) return
  const node = getNode(chapter, state.nodeId)
  if (!node) return
  if (node.type === 'say') {
    const next = advanceSay(state, chapter)
    useGameStore.setState({ state: next })
    autoAdvance(useGameStore.getState, useGameStore.setState)
    handleEndNode()
  }
}

export { interpolate }
