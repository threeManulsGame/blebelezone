import { describe, expect, it } from 'vitest'
import { choiceIndexFromKey, choiceKeyLabel } from './choiceKeys'

describe('choiceKeyLabel / choiceIndexFromKey', () => {
  it('maps 1–9, 0, a–j across 20 finale slots', () => {
    const labels = Array.from({ length: 20 }, (_, i) => choiceKeyLabel(i))
    expect(labels).toEqual([
      '1',
      '2',
      '3',
      '4',
      '5',
      '6',
      '7',
      '8',
      '9',
      '0',
      'a',
      'b',
      'c',
      'd',
      'e',
      'f',
      'g',
      'h',
      'i',
      'j',
    ])
    expect(choiceIndexFromKey('1')).toBe(0)
    expect(choiceIndexFromKey('9')).toBe(8)
    expect(choiceIndexFromKey('0')).toBe(9)
    expect(choiceIndexFromKey('a')).toBe(10)
    expect(choiceIndexFromKey('J')).toBe(19)
    expect(choiceIndexFromKey('k')).toBeNull()
  })
})
