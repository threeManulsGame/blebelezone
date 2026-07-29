import { useEffect, useMemo, useState } from 'react'
import { choiceIndexFromKey, choiceKeyLabel } from './choiceKeys'
import { uiClicksSuppressed } from './touchGuard'

export type ChoiceOptionView = {
  text: string
  group?: string
  locked?: boolean
  lockHint?: string
  /** Original index in the choice node options array */
  sourceIndex: number
}

interface Props {
  options: ChoiceOptionView[]
  onChoose: (sourceIndex: number) => void
  /** When true, keyboard selection is disabled (e.g. history modal open) */
  inputSuspended?: boolean
}

export function ChoiceList({ options, onChoose, inputSuspended = false }: Props) {
  const unlocked = useMemo(
    () => options.map((o, i) => ({ ...o, viewIndex: i })).filter((o) => !o.locked),
    [options],
  )
  const [focus, setFocus] = useState(-1)
  const [kbdNav, setKbdNav] = useState(false)

  const groups = useMemo(() => {
    const map = new Map<string, ChoiceOptionView[]>()
    options.forEach((o) => {
      const g = o.group || ''
      if (!map.has(g)) map.set(g, [])
      map.get(g)!.push(o)
    })
    return [...map.entries()]
  }, [options])

  useEffect(() => {
    setFocus(-1)
    setKbdNav(false)
  }, [options])

  useEffect(() => {
    if (inputSuspended) return
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return
      if (!unlocked.length) return
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setKbdNav(true)
        setFocus((f) => (f < 0 ? 0 : (f + 1) % unlocked.length))
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setKbdNav(true)
        setFocus((f) => (f < 0 ? unlocked.length - 1 : (f - 1 + unlocked.length) % unlocked.length))
      } else if (e.key === 'Enter') {
        if (focus < 0) return
        e.preventDefault()
        const opt = unlocked[focus]
        if (opt) onChoose(opt.sourceIndex)
      } else {
        const i = choiceIndexFromKey(e.key)
        if (i != null && i < unlocked.length) {
          e.preventDefault()
          onChoose(unlocked[i].sourceIndex)
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [focus, onChoose, unlocked, inputSuspended])

  const unlockedLabel = new Map<number, string>()
  unlocked.forEach((o, i) => unlockedLabel.set(o.sourceIndex, choiceKeyLabel(i)))

  return (
    <div className="choice-board">
      {groups.map(([label, items]) => (
        <div key={label || 'default'} className="choice-group">
          {label ? <div className="choice-group-label">{label}</div> : null}
          <ul className="choice-list">
            {items.map((o) => {
              const unlockedIdx = unlocked.findIndex((u) => u.sourceIndex === o.sourceIndex)
              const isFocus = kbdNav && !o.locked && unlockedIdx === focus
              return (
                <li key={o.sourceIndex}>
                  <button
                    type="button"
                    className={`choice-btn ${isFocus ? 'focus' : ''} ${o.locked ? 'locked' : ''}`}
                    disabled={o.locked || inputSuspended}
                    aria-disabled={o.locked || inputSuspended || undefined}
                    title={o.locked ? o.lockHint || 'Пока недоступно' : undefined}
                    onClick={() => {
                      if (o.locked || inputSuspended) return
                      if (uiClicksSuppressed()) return
                      onChoose(o.sourceIndex)
                    }}
                    onMouseEnter={() => {
                      if (typeof window !== 'undefined') {
                        const coarse = window.matchMedia('(hover: none), (pointer: coarse)').matches
                        if (coarse) return
                      }
                      if (!o.locked && unlockedIdx >= 0) {
                        setKbdNav(true)
                        setFocus(unlockedIdx)
                      }
                    }}
                  >
                    <span className="choice-num" aria-hidden>
                      {o.locked ? '·' : unlockedLabel.get(o.sourceIndex) || '·'}
                    </span>
                    <span className="choice-text">
                      {o.text}
                      {o.locked && o.lockHint ? (
                        <span className="choice-lock-hint"> — {o.lockHint}</span>
                      ) : null}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
      <p className="choice-hint choice-hint-desktop">↑↓ и Enter · 1–9, 0, a–j</p>
      <p className="choice-hint choice-hint-mobile">нажми вариант</p>
    </div>
  )
}
