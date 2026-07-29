#!/usr/bin/env node
/**
 * Download campaign loop from YouTube → public/audio/bgm-campaign.ogg
 * Private friends server only. Re-run to refresh the track.
 */
import { spawn } from 'node:child_process'
import { mkdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const audioDir = path.join(__dirname, '../public/audio')
const url = process.env.CAMPAIGN_BGM_URL || 'https://www.youtube.com/watch?v=g0-XyAxkgzg'
const tmpBase = path.join('/tmp', 'zone-campaign-dl')

function run(cmd, args) {
  return new Promise((resolve, reject) => {
    const p = spawn(cmd, args, { stdio: 'inherit' })
    p.on('close', (c) => (c === 0 ? resolve() : reject(new Error(`${cmd} exit ${c}`))))
  })
}

async function main() {
  await mkdir(audioDir, { recursive: true })
  await run('yt-dlp', [
    '-f',
    'ba[ext=m4a]/ba/b',
    '--extractor-args',
    'youtube:player_client=android,web',
    '-o',
    `${tmpBase}.%(ext)s`,
    url,
  ])
  const { readdirSync } = await import('node:fs')
  const match = readdirSync('/tmp')
    .map((f) => `/tmp/${f}`)
    .find((f) => f.startsWith(tmpBase) && !f.endsWith('.part'))
  if (!match) throw new Error('download missing')
  const out = path.join(audioDir, 'bgm-campaign.ogg')
  await run('ffmpeg', ['-y', '-i', match, '-vn', '-c:a', 'libvorbis', '-q:a', '5', out])
  console.log('wrote', out)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
