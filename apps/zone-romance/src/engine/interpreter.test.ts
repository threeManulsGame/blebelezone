import { describe, expect, it } from 'vitest'
import {
  applyEffects,
  applyBranch,
  chooseOption,
  pickDeepEnding,
  interpolate,
  lowestAffectionCast,
  optionIsLocked,
} from './interpreter'
import type { Chapter } from '../story/schema'
import { GOOD_ID, ROUTE_THRESHOLD } from '../story/schema'

const base = {
  episodeId: 'ep0',
  nodeId: 'c1',
  flags: {},
  affection: {},
  nickname: 'Тестер',
  playerGender: 'n' as const,
}

const chapter: Chapter = {
  id: 'ep0',
  title: 'smoke',
  start: 'c1',
  nodes: [
    {
      id: 'c1',
      type: 'choice',
      text: 'Куда?',
      options: [
        {
          text: 'К Марте',
          next: 'end',
          effects: { addAffection: { MartaDera: 2 }, romanceToward: 'MartaDera' },
        },
        {
          text: 'К Гуду (bad)',
          next: 'end',
          effects: { romanceToward: GOOD_ID, addAffection: { [GOOD_ID]: 5 } },
        },
        {
          text: 'Locked',
          next: 'end',
          requireFlags: { key: true },
          effects: { addAffection: { lozhka: 1 } },
        },
      ],
    },
    {
      id: 'br',
      type: 'branch',
      cases: [
        { when: { save_common: true }, next: 'end' },
        { whenLowest: 'segik', next: 'end' },
      ],
      else: 'end',
    },
    { id: 'end', type: 'end', text: 'Конец', endingId: 'ending_friend' },
  ],
}

describe('interpreter', () => {
  it('rejects Good romance effects', () => {
    const s = applyEffects(base, {
      romanceToward: GOOD_ID,
      addAffection: { [GOOD_ID]: 10 },
    })
    expect(s.affection[GOOD_ID]).toBeUndefined()
  })

  it('applies Marta affection without double-count from romanceToward', () => {
    const s = chooseOption(base, chapter, 0)
    expect(s.affection.MartaDera).toBe(2)
    expect(s.flags.route_MartaDera).toBe(true)
    expect(s.nodeId).toBe('end')
  })

  it('does not raise Good affection via choice', () => {
    const s = chooseOption(base, chapter, 1)
    expect(s.affection[GOOD_ID]).toBeUndefined()
  })

  it('blocks locked options silently at engine layer', () => {
    const s = chooseOption(base, chapter, 2)
    expect(s.nodeId).toBe('c1')
    expect(s.affection.lozhka).toBeUndefined()
  })

  it('optionIsLocked reports requireFlags', () => {
    expect(optionIsLocked(base, { key: true })).toBe(true)
    expect(optionIsLocked({ ...base, flags: { key: true } }, { key: true })).toBe(false)
  })

  it('picks deep ending by affection with threshold and alpha ties', () => {
    expect(pickDeepEnding({ lozhka: ROUTE_THRESHOLD, MartaDera: 1 })).toBe('ending_lozhka')
    expect(pickDeepEnding({ Noxikly: ROUTE_THRESHOLD, vasikir: 2 })).toBe('ending_noxikly')
    expect(pickDeepEnding({ Catanser: ROUTE_THRESHOLD })).toBe('ending_catanser')
    expect(pickDeepEnding({})).toBe('ending_friend')
    expect(pickDeepEnding({ MartaDera: 1 })).toBe('ending_friend')
    expect(pickDeepEnding({ MartaDera: 99 }, { friend_path: true })).toBe('ending_friend')
    // Alphabetical tie-break at equal high scores
    expect(
      pickDeepEnding({ MartaDera: ROUTE_THRESHOLD, Crackenfog: ROUTE_THRESHOLD }),
    ).toBe('ending_crackenfog')
    // Deferred routes reachable at threshold
    expect(pickDeepEnding({ Mel: ROUTE_THRESHOLD })).toBe('ending_mel')
    expect(pickDeepEnding({ Mel: ROUTE_THRESHOLD - 1 })).toBe('ending_friend')
    expect(pickDeepEnding({ Mel: ROUTE_THRESHOLD }, { romance_lock: 'Mel' })).toBe('ending_mel')
  })

  it('interpolates nickname and gender tokens', () => {
    expect(interpolate('Привет, {nick}!', 'Зоня')).toBe('Привет, Зоня!')
    expect(interpolate('Ты {g:пришёл|пришла|пришло}', 'x', 'm')).toBe('Ты пришёл')
    expect(interpolate('Ты {g:пришёл|пришла|пришло}', 'x', 'f')).toBe('Ты пришла')
    expect(interpolate('Ты {g:пришёл|пришла|пришло}', 'x', 'n')).toBe('Ты пришло')
  })

  it('lowestAffectionCast is deterministic', () => {
    expect(lowestAffectionCast({ MartaDera: 5, lozhka: 0, segik: 0 }, ['MartaDera', 'lozhka', 'segik'])).toBe(
      'lozhka',
    )
  })

  it('applyBranch follows when and whenLowest', () => {
    const withFlag = applyBranch(
      { ...base, nodeId: 'br', flags: { save_common: true } },
      chapter,
    )
    expect(withFlag.nodeId).toBe('end')

    const low = applyBranch(
      {
        ...base,
        nodeId: 'br',
        flags: {},
        affection: { segik: 0, MartaDera: 10, Apollon_Grief: 99 },
      },
      chapter,
    )
    // whenLowest segik only fires if segik is global lowest among ALL romance ids —
    // pad others high so segik wins
    const padded: Record<string, number> = {}
    for (const id of Object.keys(
      {
        MartaDera: 1,
        lozhka: 1,
        Crackenfog: 1,
        Noxikly: 1,
        NE_nektor: 1,
        GrusianSalt: 1,
        vasikir: 1,
        Apollon_Grief: 1,
        Wulfus: 1,
        Catanser: 1,
        Kapial: 1,
        Mel: 1,
        Ayumi_Mori: 1,
        DoctorMaysi: 1,
        Trepang: 1,
        RusskiRibak389: 1,
        Oniscidea: 1,
        Tz055: 1,
      },
    )) {
      padded[id] = 5
    }
    padded.segik = 0
    const low2 = applyBranch(
      { ...base, nodeId: 'br', flags: {}, affection: padded },
      chapter,
    )
    expect(low2.flags.departed_id).toBe('segik')
    expect(low2.nodeId).toBe('end')
    expect(low.nodeId).toBe('end')
  })
})
