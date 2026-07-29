import type { CastCharacter, CastFile } from '../story/schema'

export type ConsentStatus = 'approved' | 'pending' | 'blocked' | 'fictionalize'

/** Prefer bust; SkinPortrait falls back to avatar/minotar if bust 404s */
export function skinUrl(skinUsername: string, size = 180): string {
  // Prefer full-body for stage immersion; bust remains a fallback in SkinPortrait.
  return `https://mc-heads.net/body/${encodeURIComponent(skinUsername)}/${size}`
}

export function canShowLiveSkin(
  characterId: string,
  consent: Record<string, ConsentStatus>,
): boolean {
  return consent[characterId] === 'approved'
}

export function resolvePortrait(
  character: CastCharacter | undefined,
  consent: Record<string, ConsentStatus>,
): { url: string | null; label: string } {
  if (!character) return { url: null, label: '?' }
  if (!canShowLiveSkin(character.id, consent)) {
    return { url: null, label: character.displayName }
  }
  return { url: skinUrl(character.skinUsername), label: character.displayName }
}

export function indexCast(cast: CastFile): Record<string, CastCharacter> {
  return Object.fromEntries(cast.characters.map((c) => [c.id, c]))
}

export const SCENE_BG: Record<string, string> = {
  lobby: '/assets/bg/lobby.jpg',
  zone_s9: '/assets/bg/zone_s9.jpg',
  obshaga: '/assets/bg/obshaga.jpg',
  sklad: '/assets/bg/sklad.jpg',
  portal: '/assets/bg/portal.jpg',
  forest: '/assets/bg/forest.jpg',
  bezdna_s10: '/assets/bg/bezdna_s10.jpg',
  crystal: '/assets/bg/crystal.jpg',
  fog: '/assets/bg/fog.jpg',
  night: '/assets/bg/night.jpg',
  ppl_plaza: '/assets/bg/ppl_plaza.jpg',
  builders_den: '/assets/bg/builders_den.jpg',
  mason_lodge: '/assets/bg/mason_lodge.jpg',
  ice_biome: '/assets/bg/ice_biome.jpg',
  spider_biome: '/assets/bg/spider_biome.jpg',
  living_biome: '/assets/bg/living_biome.jpg',
  event_stage: '/assets/bg/event_stage.jpg',
  city_grid: '/assets/bg/city_grid.jpg',
  helper_chat: '/assets/bg/helper_chat.jpg',
  rooftop_bar: '/assets/bg/rooftop_bar.jpg',
  dam_edge: '/assets/bg/dam_edge.jpg',
  meme_chapel: '/assets/bg/meme_chapel.jpg',
  voice_booth: '/assets/bg/voice_booth.jpg',
  soup_kitchen: '/assets/bg/soup_kitchen.jpg',
  archive_vault: '/assets/bg/archive_vault.jpg',
  radio_tower: '/assets/bg/radio_tower.jpg',
  twilight_bridge: '/assets/bg/twilight_bridge.jpg',
  market_lane: '/assets/bg/market_lane.jpg',
  spawn_rim: '/assets/bg/spawn_rim.jpg',
}

/** Single loop for full playthrough (private campaign). */
export const CAMPAIGN_BGM = '/audio/bgm-campaign.ogg'

/** All BGM requests resolve to the campaign loop — no mid-game track swaps. */
export function resolveBgm(_requested?: string | null): string {
  return CAMPAIGN_BGM
}

export const SCENE_BGM: Record<string, string> = {
  lobby: '/audio/bgm-lobby-alt.ogg',
  zone_s9: '/audio/bgm-soft.ogg',
  obshaga: '/audio/bgm-obshaga.ogg',
  sklad: '/audio/bgm-sklad-deep.ogg',
  portal: '/audio/bgm-portal.ogg',
  forest: '/audio/bgm-forest.ogg',
  bezdna_s10: '/audio/bgm-fog.ogg',
  crystal: '/audio/bgm-crystal.ogg',
  fog: '/audio/bgm-twilight.ogg',
  night: '/audio/bgm-night-solitude.ogg',
  ppl_plaza: '/audio/bgm-ppl.ogg',
  builders_den: '/audio/bgm-builders.ogg',
  mason_lodge: '/audio/bgm-night.ogg',
  ice_biome: '/audio/bgm-ice.ogg',
  spider_biome: '/audio/bgm-spider.ogg',
  living_biome: '/audio/bgm-forest.ogg',
  event_stage: '/audio/bgm-event.ogg',
  city_grid: '/audio/bgm-city.ogg',
  helper_chat: '/audio/bgm-helper.ogg',
  rooftop_bar: '/audio/bgm-party.ogg',
  dam_edge: '/audio/bgm-dam.ogg',
  meme_chapel: '/audio/bgm-meme.ogg',
  voice_booth: '/audio/bgm-voice-booth.ogg',
  soup_kitchen: '/audio/bgm-kitchen.ogg',
  archive_vault: '/audio/bgm-archive.ogg',
  radio_tower: '/audio/bgm-radio.ogg',
  twilight_bridge: '/audio/bgm-twilight.ogg',
  market_lane: '/audio/bgm-market.ogg',
  spawn_rim: '/audio/bgm-romance.ogg',
}

/** Every shipped loop (preload). */
export const ALL_BGM_URLS: string[] = [CAMPAIGN_BGM]

export const SCENE_LABEL_RU: Record<string, string> = {
  lobby: 'Лобби',
  zone_s9: 'Зона · сезон 9',
  obshaga: 'Общага',
  sklad: 'Склад Зоны',
  portal: 'Площадь миров',
  forest: 'Лес у подножья',
  bezdna_s10: 'Бездна · сезон 10',
  crystal: 'Внутри Бездны',
  fog: 'Туман на границе',
  night: 'Ночь у куба',
  ppl_plaza: 'ППЛ · площадь',
  builders_den: 'Логово строителей',
  mason_lodge: 'Масонская ложа',
  ice_biome: 'Ледяной биом',
  spider_biome: 'Паучий биом',
  living_biome: 'Живой биом',
  event_stage: 'Ивент-сцена',
  city_grid: 'Разметка города',
  helper_chat: 'Чат помощников',
  rooftop_bar: 'Крыша · ночной бар',
  dam_edge: 'Край плотины',
  meme_chapel: 'Часовня мемов',
  voice_booth: 'Голосовая будка',
  soup_kitchen: 'Кухня Зоны',
  archive_vault: 'Архив тумана',
  radio_tower: 'Узкий склад',
  twilight_bridge: 'Сумеречный мост',
  market_lane: 'Лесная тропа',
  spawn_rim: 'Край спавна',
}
