import { SCENE_BG, ALL_BGM_URLS } from './skinUrl'

/** Preload scene art + warm up audio decode for indie-smooth scene changes. */
export async function preloadGameAssets(): Promise<void> {
  const images = Object.values(SCENE_BG).map(
    (src) =>
      new Promise<void>((resolve) => {
        const img = new Image()
        img.onload = () => resolve()
        img.onerror = () => resolve()
        img.src = src
      }),
  )
  const audioUrls = ALL_BGM_URLS
  const audio = audioUrls.map(
    (src) =>
      new Promise<void>((resolve) => {
        const a = new Audio()
        a.preload = 'auto'
        a.oncanplaythrough = () => resolve()
        a.onerror = () => resolve()
        a.src = src
        // kick fetch
        void a.load()
        window.setTimeout(() => resolve(), 4000)
      }),
  )
  await Promise.all([...images, ...audio])
}
