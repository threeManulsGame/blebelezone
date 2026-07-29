import { ROUTE_THRESHOLD } from '../story/schema'

/** Maps romance-eligible cast id → ending node id in endings.json */
export const ROMANCE_ENDING_BY_CAST: Record<string, string> = {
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

export function pickDeepEnding(
  affection: Record<string, number>,
  flags: Record<string, boolean | number | string> = {},
): string {
  if (flags.friend_path === true) return 'ending_friend'
  if (typeof flags.romance_lock === 'string') {
    const locked = ROMANCE_ENDING_BY_CAST[flags.romance_lock]
    if (locked && (affection[flags.romance_lock] || 0) >= ROUTE_THRESHOLD) {
      return locked
    }
  }
  const scores = Object.entries(ROMANCE_ENDING_BY_CAST).map(([key, id]) => ({
    id,
    key,
    v: affection[key] || 0,
  }))
  // Highest affection, then alphabetical key for deterministic ties
  scores.sort((a, b) => {
    if (b.v !== a.v) return b.v - a.v
    return a.key.localeCompare(b.key)
  })
  if (!scores.length || scores[0].v < ROUTE_THRESHOLD) return 'ending_friend'
  return scores[0].id
}
