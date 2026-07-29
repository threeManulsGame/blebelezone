import { describe, expect, it } from 'vitest'
import { suppressUiClicks, uiClicksSuppressed } from './touchGuard'

describe('touchGuard', () => {
  it('suppresses clicks for a short window', () => {
    suppressUiClicks(200)
    expect(uiClicksSuppressed()).toBe(true)
  })
})
