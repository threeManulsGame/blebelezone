import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const root = join(dirname(fileURLToPath(import.meta.url)), '../..')
const cast = JSON.parse(readFileSync(join(root, 'public/data/cast.json'), 'utf8'))
const consent = JSON.parse(readFileSync(join(root, 'public/data/consent.json'), 'utf8'))

function walkJson(dir, out = []) {
  if (!existsSync(dir)) return out
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) walkJson(p, out)
    else if (name.endsWith('.json')) out.push(p)
  }
  return out
}

describe('cast registry', () => {
  it('locks Good romanceEligible false', () => {
    const good = cast.characters.find((c: { id: string }) => c.id === 'GoodGameIsGood')
    expect(good.romanceEligible).toBe(false)
    expect(good.depthTier).toBe('ensemble_only')
  })

  it('locks BadChatIsBot and Nektor alter as non-romance', () => {
    for (const id of ['BadChatIsBot', 'Nektor']) {
      const c = cast.characters.find((x: { id: string }) => x.id === id)
      expect(c.romanceEligible).toBe(false)
    }
  })

  it('has 19 romance eligible with 6 deep + 13 deferred', () => {
    const eligible = cast.characters.filter((c: { romanceEligible: boolean }) => c.romanceEligible)
    expect(eligible).toHaveLength(19)
    expect(cast.characters.filter((c: { depthTier: string }) => c.depthTier === 'ship1_deep')).toHaveLength(6)
    expect(cast.characters.filter((c: { depthTier: string }) => c.depthTier === 'deferred_deep')).toHaveLength(13)
    expect(cast.ship1DeepEndingIds).toHaveLength(6)
    expect(cast.ship1DeepMax).toBe(6)
  })

  it('forbids Steve/Alex placeholders on romance cast', () => {
    for (const c of cast.characters) {
      expect(/^(Steve|Alex)$/i.test(c.skinUsername)).toBe(false)
    }
  })

  it('has consent for every cast member', () => {
    for (const c of cast.characters) {
      expect(c.id in consent.entries).toBe(true)
    }
  })

  it('every story speaker exists in cast (or narrator)', () => {
    const ids = new Set(cast.characters.map((c: { id: string }) => c.id))
    ids.add('narrator')
    const files = walkJson(join(root, 'public/story')).filter((f) => !f.includes('/deferred/'))
    for (const file of files) {
      const ch = JSON.parse(readFileSync(file, 'utf8'))
      for (const n of ch.nodes || []) {
        if (n.speaker && !ids.has(n.speaker)) {
          throw new Error(`${file}: unknown speaker ${n.speaker}`)
        }
      }
    }
  })
})
