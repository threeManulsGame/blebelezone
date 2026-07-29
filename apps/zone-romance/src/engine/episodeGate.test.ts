import { describe, expect, it } from 'vitest'
import { chooseOption, getNode } from './interpreter'
import type { Chapter } from '../story/schema'

describe('episode_gate graph', () => {
  const chapter: Chapter = {
    id: 'epX',
    title: 'gate',
    start: 's1',
    nodes: [
      {
        id: 's1',
        type: 'choice',
        options: [{ text: 'go', next: 'gate' }],
      },
      { id: 'gate', type: 'end', endingId: 'episode_gate', text: 'next' },
    ],
  }

  it('choice can land on episode_gate end node', () => {
    const state = {
      episodeId: 'epX',
      nodeId: 's1',
      flags: {},
      affection: {},
      nickname: 'T',
    }
    const next = chooseOption(state, chapter, 0)
    const node = getNode(chapter, next.nodeId)
    expect(node?.type).toBe('end')
    if (node?.type === 'end') expect(node.endingId).toBe('episode_gate')
  })
})
