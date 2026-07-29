import { Howl } from 'howler'
import { CAMPAIGN_BGM } from '../lib/skinUrl'

let current: Howl | null = null
let currentSrc: string | null = null
let pendingSrc: string | null = null
let unlocked = false
let fadeMs = 900
let pausedForMute = false
let activeVolume = 0.45

export function unlockAudio(): void {
  unlocked = true
  if (pendingSrc) {
    const src = pendingSrc
    pendingSrc = null
    pendingSrc = src
  }
}

export function getPendingBgm(): string | null {
  return pendingSrc
}

export function clearPendingBgm(): void {
  pendingSrc = null
}

export function playBgm(
  src: string | undefined,
  opts: { muted: boolean; volume: number },
  extra?: { crossfadeFrom?: Howl },
): void {
  if (!src) {
    stopBgm()
    return
  }
  src = CAMPAIGN_BGM
  if (!unlocked) {
    pendingSrc = src
    return
  }
  pendingSrc = null
  activeVolume = opts.volume
  if (opts.muted) {
    if (current && currentSrc === src) {
      current.fade(current.volume(), 0, 200)
      pausedForMute = true
      return
    }
    stopBgm()
    return
  }
  if (current && currentSrc === src && !extra?.crossfadeFrom) {
    if (pausedForMute) {
      current.fade(0, opts.volume, fadeMs)
      pausedForMute = false
    } else {
      current.volume(opts.volume)
    }
    return
  }
  const prev = extra?.crossfadeFrom ?? current
  pausedForMute = false
  currentSrc = src
  const instance = new Howl({
    src: [src],
    loop: src === CAMPAIGN_BGM,
    volume: 0,
    html5: true,
    onend: () => {
      if (src === CAMPAIGN_BGM) return
      if (current !== instance || currentSrc !== src) return
      playBgm(src, { muted: false, volume: activeVolume }, { crossfadeFrom: instance })
    },
    onloaderror: (_id, err) => {
      console.warn('[bgm] load failed', src, err)
    },
  })
  current = instance
  instance.play()
  instance.fade(0, opts.volume, fadeMs)
  if (prev && prev !== current) {
    const old = prev
    old.fade(old.volume(), 0, fadeMs)
    const clear = () => {
      old.stop()
      old.unload()
    }
    if (typeof window !== 'undefined') window.setTimeout(clear, fadeMs + 40)
    else clear()
  }
}

export function stopBgm(): void {
  pausedForMute = false
  currentSrc = null
  pendingSrc = null
  if (current) {
    const dying = current
    current = null
    dying.fade(dying.volume(), 0, 320)
    const clear = () => {
      dying.stop()
      dying.unload()
    }
    if (typeof window !== 'undefined') window.setTimeout(clear, 360)
    else clear()
  }
}

export function setMuted(muted: boolean, volume: number, src?: string): void {
  if (muted) {
    if (current) {
      current.fade(current.volume(), 0, 200)
      pausedForMute = true
    }
    return
  }
  if (src) playBgm(src, { muted: false, volume })
}
