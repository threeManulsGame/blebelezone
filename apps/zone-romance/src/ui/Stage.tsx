import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { suppressUiClicks, uiClicksSuppressed } from './touchGuard'

interface Props {
  name: string
  text: string
  onContinue?: () => void
  showContinue?: boolean
  inputSuspended?: boolean
}

export function DialogueBox({ name, text, onContinue, showContinue, inputSuspended = false }: Props) {
  const [shown, setShown] = useState('')
  const [done, setDone] = useState(false)
  const ignoreClickUntil = useRef(0)

  useEffect(() => {
    setShown('')
    setDone(false)
    let i = 0
    const preferReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (preferReduced) {
      setShown(text)
      setDone(true)
      return
    }
    const id = window.setInterval(() => {
      i += 1
      setShown(text.slice(0, i))
      if (i >= text.length) {
        window.clearInterval(id)
        setDone(true)
      }
    }, 16)
    return () => window.clearInterval(id)
  }, [text])

  const finishOrContinue = () => {
    if (inputSuspended) return
    if (!done) {
      setShown(text)
      setDone(true)
      return
    }
    suppressUiClicks(450)
    onContinue?.()
  }

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!showContinue || inputSuspended) return
    if (e.pointerType === 'touch' || e.pointerType === 'pen') {
      // Cancel the following compatibility mouse/click per Pointer Events.
      e.preventDefault()
    }
  }

  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!showContinue || inputSuspended) return
    if (e.pointerType === 'mouse' && e.button !== 0) return
    if (e.pointerType === 'touch' || e.pointerType === 'pen') {
      ignoreClickUntil.current = performance.now() + 450
      finishOrContinue()
    }
  }

  const onClick = () => {
    if (!showContinue) return
    if (uiClicksSuppressed()) return
    if (performance.now() < ignoreClickUntil.current) return
    finishOrContinue()
  }

  const fullLabel = name ? `${name}. ${text}` : text

  return (
    <div
      className="dialogue-box"
      onClick={onClick}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onKeyDown={(e) => {
        if (inputSuspended) return
        if (showContinue && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault()
          finishOrContinue()
        }
      }}
      role={showContinue ? 'button' : 'dialog'}
      tabIndex={showContinue ? 0 : undefined}
      aria-label={showContinue ? 'Продолжить диалог' : 'Диалог'}
    >
      <span className="sr-only">{fullLabel}</span>
      {name ? (
        <div className="dialogue-name" aria-hidden="true">
          {name}
        </div>
      ) : null}
      <p className="dialogue-text" aria-hidden="true">
        {shown}
      </p>
      {showContinue ? (
        <div className="dialogue-hint" aria-hidden="true">
          {done ? 'нажми ▸' : '…'}
        </div>
      ) : null}
    </div>
  )
}
