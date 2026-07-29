/** Keyboard labels for choice lists — kept out of ChoiceList.tsx for Fast Refresh. */

/** 1–9 → indices 0–8; 0 → 9; a–j → 10–19 */
export function choiceKeyLabel(index: number): string {
  if (index < 9) return String(index + 1)
  if (index === 9) return '0'
  if (index >= 10 && index < 20) return 'abcdefghij'[index - 10]
  return '·'
}

export function choiceIndexFromKey(key: string): number | null {
  if (key >= '1' && key <= '9') return Number(key) - 1
  if (key === '0') return 9
  const letter = key.toLowerCase()
  if (letter.length === 1 && letter >= 'a' && letter <= 'j') {
    return 10 + (letter.charCodeAt(0) - 'a'.charCodeAt(0))
  }
  return null
}
