#!/usr/bin/env node
/**
 * Download CC0 BGM from OpenGameArt into public/audio/.
 * Re-run when refreshing the soundtrack; then update license.json + SCENE_BGM.
 */
import { createWriteStream } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import { pipeline } from 'node:stream/promises'
import { spawn } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const audioDir = path.join(__dirname, '../public/audio')

/** [localName, url] */
const TRACKS = [
  ['src-catacomb.ogg', 'https://opengameart.org/sites/default/files/Catacomb.ogg'],
  ['src-brightwood.ogg', 'https://opengameart.org/sites/default/files/Brightwood_0.ogg'],
  ['src-bleakwood.ogg', 'https://opengameart.org/sites/default/files/Bleakwood.ogg'],
  ['src-underground.ogg', 'https://opengameart.org/sites/default/files/Underground_1.ogg'],
  [
    'src-night-solitude.ogg',
    'https://opengameart.org/sites/default/files/Nighttime%20Solitude%20%5BCC0%5D.ogg',
  ],
  ['src-spacetheme.ogg', 'https://opengameart.org/sites/default/files/spacetheme.ogg'],
  ['src-ambient-ish.ogg', 'https://opengameart.org/sites/default/files/ambient-ish.ogg'],
  [
    'src-deathly.ogg',
    'https://opengameart.org/sites/default/files/deathly_ambience_ambient-ish_remix.ogg',
  ],
  [
    'src-earth.ogg',
    'https://opengameart.org/sites/default/files/Ove%20-%20Earth%20Is%20All%20We%20Have%20_1.ogg',
  ],
  [
    'src-dark-blue.ogg',
    'https://opengameart.org/sites/default/files/Ove%20Melaa%20-%20Dark%20Blue_1.ogg',
  ],
  [
    'src-green-grass.ogg',
    'https://opengameart.org/sites/default/files/Ove%20Melaa%20-%20Approaching%20The%20Green%20Grass.ogg',
  ],
  [
    'src-zombie-ambient.ogg',
    'https://opengameart.org/sites/default/files/Ove%20Melaa%20-%20ZombieAmbient_1.ogg',
  ],
  [
    'src-italo-party.ogg',
    'https://opengameart.org/sites/default/files/Ove%20Melaa%20-%20ItaloLoopDikkoDikko_1.ogg',
  ],
  ['src-goat.ogg', 'https://opengameart.org/sites/default/files/Ove%20Melaa%20-%20GOAT.ogg'],
  [
    'src-dead-buried.ogg',
    'https://opengameart.org/sites/default/files/Ove%20Melaa%20-%20Dead%2C%20Buried%20and%20Cold%28Ambient%20Pad%29_0.ogg',
  ],
  [
    'src-they-came.ogg',
    'https://opengameart.org/sites/default/files/Ove%20Melaa%20-%20They%20Came%20By%20Boat_1.ogg',
  ],
]

async function download(name, url) {
  const dest = path.join(audioDir, name)
  const res = await fetch(url, { redirect: 'follow' })
  if (!res.ok) throw new Error(`${name}: HTTP ${res.status}`)
  await pipeline(res.body, createWriteStream(dest))
}

function ffmpeg(args) {
  return new Promise((resolve, reject) => {
    const p = spawn('ffmpeg', args, { stdio: 'inherit' })
    p.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg ${code}`))))
  })
}

/** Trim + light loudnorm for game BGM (~2:40 loop-friendly). */
async function bake(srcName, outName, { start = 0, duration = 160 } = {}) {
  const src = path.join(audioDir, srcName)
  const out = path.join(audioDir, outName)
  await ffmpeg([
    '-y',
    '-ss',
    String(start),
    '-t',
    String(duration),
    '-i',
    src,
    '-af',
    'afade=t=in:st=0:d=3,afade=t=out:st=' + (duration - 4) + ':d=4,loudnorm=I=-18:TP=-1.5:LRA=11',
    '-c:a',
    'libvorbis',
    '-q:a',
    '5',
    out,
  ])
}

async function main() {
  await mkdir(audioDir, { recursive: true })
  for (const [name, url] of TRACKS) {
    process.stdout.write(`download ${name}…\n`)
    await download(name, url)
  }

  const bakes = [
    ['src-catacomb.ogg', 'bgm-archive.ogg', { duration: 150 }],
    ['src-brightwood.ogg', 'bgm-market.ogg', { duration: 140 }],
    ['src-bleakwood.ogg', 'bgm-twilight.ogg', { duration: 140 }],
    ['src-underground.ogg', 'bgm-sklad-deep.ogg', { duration: 150 }],
    ['src-night-solitude.ogg', 'bgm-night-solitude.ogg', { duration: 180 }],
    ['src-spacetheme.ogg', 'bgm-portal.ogg', { duration: 120 }],
    ['src-ambient-ish.ogg', 'bgm-lobby-alt.ogg', { duration: 90 }],
    ['src-deathly.ogg', 'bgm-chaos.ogg', { duration: 100 }],
    ['src-earth.ogg', 'bgm-romance.ogg', { duration: 150 }],
    ['src-dark-blue.ogg', 'bgm-void.ogg', { duration: 130 }],
    ['src-green-grass.ogg', 'bgm-obshaga.ogg', { duration: 140 }],
    ['src-zombie-ambient.ogg', 'bgm-dam.ogg', { duration: 100 }],
    ['src-italo-party.ogg', 'bgm-party.ogg', { duration: 90 }],
    ['src-goat.ogg', 'bgm-meme.ogg', { duration: 100 }],
    ['src-dead-buried.ogg', 'bgm-voice-booth.ogg', { duration: 110 }],
    ['src-they-came.ogg', 'bgm-kitchen.ogg', { duration: 120 }],
    ['src-brightwood.ogg', 'bgm-builders.ogg', { start: 30, duration: 130 }],
    ['src-catacomb.ogg', 'bgm-radio.ogg', { start: 45, duration: 130 }],
    ['src-bleakwood.ogg', 'bgm-ice.ogg', { start: 20, duration: 130 }],
    ['src-underground.ogg', 'bgm-spider.ogg', { start: 10, duration: 130 }],
    ['src-spacetheme.ogg', 'bgm-city.ogg', { start: 15, duration: 120 }],
    ['src-earth.ogg', 'bgm-event.ogg', { start: 20, duration: 140 }],
    ['src-ambient-ish.ogg', 'bgm-helper.ogg', { start: 5, duration: 85 }],
    ['src-deathly.ogg', 'bgm-ppl.ogg', { start: 8, duration: 95 }],
  ]

  for (const [src, out, opts] of bakes) {
    process.stdout.write(`bake ${out}…\n`)
    await bake(src, out, opts)
  }

  process.stdout.write('done — update license.json and SCENE_BGM if mappings changed.\n')
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
