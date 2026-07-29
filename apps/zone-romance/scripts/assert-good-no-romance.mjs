#!/usr/bin/env node
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const cast = JSON.parse(readFileSync(join(root, 'public/data/cast.json'), 'utf8'))
const good = cast.characters.find((c) => c.id === 'GoodGameIsGood')
if (!good || good.romanceEligible !== false) {
  console.error('assert:good-no-romance FAILED')
  process.exit(1)
}
console.log('assert:good-no-romance OK')
