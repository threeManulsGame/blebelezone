export type DialogueLogLine = {
  speaker: string
  text: string
}

type Props = {
  open: boolean
  lines: DialogueLogLine[]
  onClose: () => void
}

export function DialogueHistory({ open, lines, onClose }: Props) {
  if (!open) return null
  return (
    <div
      className="dialogue-history"
      role="dialog"
      aria-modal="true"
      aria-label="История диалога"
    >
      <div className="dialogue-history-panel">
        <div className="dialogue-history-head">
          <strong>История</strong>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Закрыть историю">
            <span className="icon-glyph" aria-hidden>
              ×
            </span>
          </button>
        </div>
        <ol className="dialogue-history-list">
          {lines.length === 0 ? (
            <li className="dialogue-history-empty">Пока пусто — продолжайте читать.</li>
          ) : (
            lines.map((line, i) => (
              <li key={`${i}-${line.speaker}-${line.text.slice(0, 24)}`}>
                {line.speaker ? <span className="dialogue-history-speaker">{line.speaker}</span> : null}
                <span className="dialogue-history-text">{line.text}</span>
              </li>
            ))
          )}
        </ol>
      </div>
    </div>
  )
}
