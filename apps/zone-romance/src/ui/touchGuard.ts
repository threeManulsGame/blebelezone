/** Suppress stray compatibility clicks after a touch advance (say → choice). */
let until = 0

export function suppressUiClicks(ms = 420): void {
  until = Math.max(until, performance.now() + ms)
}

export function uiClicksSuppressed(): boolean {
  return performance.now() < until
}
