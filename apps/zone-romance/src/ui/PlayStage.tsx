import { useEffect, useState } from 'react'
import { advanceDialogue, interpolate, useGameStore } from '../state/gameStore'
import { getNode, optionIsLocked } from '../engine/interpreter'
import { ROMANCE_ENDING_BY_CAST } from '../engine/romanceEndings'
import { indexCast, SCENE_BG, SCENE_BGM, SCENE_LABEL_RU, resolveBgm } from '../lib/skinUrl'
import { SkinPortrait } from './SkinPortrait'
import { DialogueBox } from './Stage'
import { ChoiceList } from './ChoiceList'
import { DialogueHistory } from './DialogueHistory'
import { playBgm } from '../audio/howlerBus'

const FINALE_GROUPS: Record<string, string> = {
  MartaDera: 'Сердце горы',
  lozhka: 'Сердце горы',
  Crackenfog: 'Сердце горы',
  Noxikly: 'Сердце горы',
  NE_nektor: 'Сердце горы',
  GrusianSalt: 'Сердце горы',
  vasikir: 'Сердце горы',
  Apollon_Grief: 'Общага',
  Wulfus: 'Общага',
  Catanser: 'Общага',
  Kapial: 'Общага',
  Mel: 'Общага',
  segik: 'Общага',
  Trepang: 'Общага',
  Oniscidea: 'Общага',
  Ayumi_Mori: 'Смена',
  DoctorMaysi: 'Смена',
  RusskiRibak389: 'Смена',
  Tz055: 'Смена',
}

export function PlayStage() {
  const chapter = useGameStore((s) => s.chapter)
  const state = useGameStore((s) => s.state)
  const cast = useGameStore((s) => s.cast)
  const consent = useGameStore((s) => s.consent)
  const choose = useGameStore((s) => s.choose)
  const muted = useGameStore((s) => s.muted)
  const volume = useGameStore((s) => s.volume)
  const toggleMute = useGameStore((s) => s.toggleMute)
  const setVolume = useGameStore((s) => s.setVolume)
  const persist = useGameStore((s) => s.persist)
  const epFlash = useGameStore((s) => s.epFlash)
  const assetsReady = useGameStore((s) => s.assetsReady)
  const playerGender = useGameStore((s) => s.playerGender)
  const loadError = useGameStore((s) => s.loadError)
  const loadData = useGameStore((s) => s.loadData)
  const dialogueLog = useGameStore((s) => s.dialogueLog)
  const pushDialogueLog = useGameStore((s) => s.pushDialogueLog)
  const [historyOpen, setHistoryOpen] = useState(false)

  const node = chapter ? getNode(chapter, state.nodeId) : undefined
  const bgKey = node && 'bg' in node && node.bg ? node.bg : 'lobby'
  const nodeBgm = node && 'bgm' in node ? node.bgm : undefined
  const moodBgm = SCENE_BGM[bgKey]
  const gender = playerGender || state.playerGender || 'n'

  useEffect(() => {
    useGameStore.getState().tickAuto()
  }, [state.nodeId, chapter?.id])

  useEffect(() => {
    const src = resolveBgm(nodeBgm || moodBgm)
    if (!src) return
    useGameStore.setState({ currentBgm: src })
    playBgm(src, { muted, volume })
  }, [bgKey, nodeBgm, moodBgm, muted, volume, state.nodeId])

  useEffect(() => {
    if (!node || node.type !== 'say' || !chapter || !cast) return
    const byId = indexCast(cast)
    const speakerId = node.speaker
    const speaker = speakerId ? byId[speakerId] : undefined
    const speakerName =
      speaker?.displayName || (speakerId === 'narrator' ? '' : speakerId || '')
    const line = interpolate(node.text, state.nickname, gender)
    pushDialogueLog({ speaker: speakerName, text: line })
  }, [node, state.nodeId, chapter, cast, state.nickname, gender, pushDialogueLog])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (historyOpen) {
          e.preventDefault()
          setHistoryOpen(false)
        }
        return
      }
      if (historyOpen) return
      if (!node || node.type !== 'say') return
      if (e.key === 'Enter' || e.key === ' ') {
        const t = e.target as HTMLElement | null
        if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return
        e.preventDefault()
        advanceDialogue()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [node, state.nodeId, historyOpen])
  if (loadError && !cast) {
    return (
      <div className="loading">
        Ошибка загрузки. <button type="button" onClick={() => void loadData()}>Повторить</button>
      </div>
    )
  }
  if (!chapter || !cast) return <div className="loading">Загрузка…</div>
  if (!node) return <div className="loading">Узел не найден</div>

  const byId = indexCast(cast)
  const speakerId = 'speaker' in node ? node.speaker : undefined
  const speaker = speakerId ? byId[speakerId] : undefined
  const bgUrl = SCENE_BG[bgKey] || SCENE_BG.lobby
  const portraitVariant = speakerId === 'Nektor' ? 'alter' : 'default'

  const name = speaker?.displayName || (speakerId === 'narrator' ? '' : speakerId || '')
  const rawText =
    node.type === 'say'
      ? node.text
      : node.type === 'choice'
        ? node.text || ''
        : node.type === 'end'
          ? node.text
          : ''

  const aff = state.affection
  const romanceIds = Object.keys(ROMANCE_ENDING_BY_CAST)
  const warmth = romanceIds.reduce((s, id) => s + (aff[id] || 0), 0)
  const topLis = romanceIds
    .filter((id) => (aff[id] || 0) > 0)
    .sort((a, b) => (aff[b] || 0) - (aff[a] || 0) || a.localeCompare(b))
    .slice(0, 3)
    .map((id) => ({
      id,
      name: byId[id]?.displayName || id,
      v: aff[id] || 0,
    }))
  const maxMeter = Math.max(8, ...topLis.map((t) => t.v), 1)

  const choiceViews =
    node.type === 'choice'
      ? node.options.map((o, sourceIndex) => {
          const toward = o.effects?.romanceToward
          const group = o.effects?.setFlag?.friend_path
            ? 'Круг'
            : toward
              ? FINALE_GROUPS[toward] || 'Зона'
              : undefined
          const locked = optionIsLocked(state, o.requireFlags)
          const lockHint = locked ? 'пока закрыто' : undefined
          return {
            text: locked ? 'Путь ещё закрыт' : interpolate(o.text, state.nickname, gender),
            group: locked ? undefined : group,
            locked,
            lockHint,
            sourceIndex,
          }
        })
      : []

  const text = interpolate(rawText, state.nickname, gender)

  return (
    <div
      className={`stage scene-${bgKey}${node.type === 'choice' ? ' stage-choosing' : ''}`}
      data-scene={bgKey}
    >
      <div
        key={bgUrl}
        className="stage-bg"
        style={{ backgroundImage: `url(${bgUrl})` }}
        aria-hidden
      />
      <div className="stage-grade" aria-hidden />
      <div className="stage-vignette" aria-hidden />
      <div className="stage-grain" aria-hidden />

      {epFlash ? (
        <div className="ep-flash" role="status">
          <span className="ep-flash-label">Далее</span>
          <strong>{epFlash}</strong>
        </div>
      ) : null}

      <div className="stage-ui">
        <div className="stage-top">
          <span className="ep-label">
            {chapter.title} · {state.nickname}
            {!assetsReady ? ' · …' : ''}
          </span>
          <div className="aff-hud" aria-label="Настроение" title="Как тепло тебе в Зоне">
            {topLis.length === 0 ? (
              <span className="aff-chip">всё только начинается</span>
            ) : (
              topLis.map((t) => (
                <span key={t.id} className="aff-meter hot" title={`${t.name}: ${t.v}`}>
                  <span className="aff-meter-name">{t.name}</span>
                  <span className="aff-meter-bar" aria-hidden>
                    <span
                      className="aff-meter-fill"
                      style={{ width: `${Math.min(100, (t.v / maxMeter) * 100)}%` }}
                    />
                  </span>
                </span>
              ))
            )}
            {warmth > 8 ? <span className="aff-chip hot">сердца горят</span> : null}
          </div>
          <div className="stage-actions">
            <label className="vol-wrap" title="Громкость">
              <span className="vol-icon" aria-hidden>
                ♪
              </span>
              <input
                className="vol-slider"
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={muted ? 0 : volume}
                onChange={(e) => setVolume(Number(e.target.value))}
                aria-label="Громкость музыки"
              />
            </label>
            <button
              type="button"
              className="icon-btn"
              onClick={toggleMute}
              aria-label={muted ? 'Включить звук' : 'Выключить звук'}
            >
              <span className="icon-glyph" aria-hidden>
                {muted ? 'M' : '♪'}
              </span>
            </button>
            <button
              type="button"
              className="icon-btn"
              onClick={() => setHistoryOpen(true)}
              aria-label="История диалога"
            >
              <span className="icon-glyph" aria-hidden>
                H
              </span>
            </button>
            <button type="button" className="icon-btn" onClick={persist} aria-label="Сохранить">
              <span className="icon-glyph" aria-hidden>
                S
              </span>
            </button>
          </div>
        </div>

        <DialogueHistory open={historyOpen} lines={dialogueLog} onClose={() => setHistoryOpen(false)} />

        <div className="stage-mid">
          {speaker && speakerId !== 'narrator' ? (
            <div className="portrait-row" key={speakerId}>
              <div className="portrait-wrap portrait-wrap-main">
                <div className="portrait-glow" aria-hidden />
                <div className="portrait-frame portrait-frame-body">
                  <SkinPortrait
                    character={speaker}
                    consent={consent}
                    size={280}
                    variant={portraitVariant}
                  />
                </div>
                <div className="portrait-name">{speaker.displayName}</div>
              </div>
              {Object.entries(state.affection)
                .filter(([id, v]) => id !== speakerId && (v as number) > 0)
                .sort((a, b) => (b[1] as number) - (a[1] as number))
                .slice(0, 2)
                .map(([id]) => {
                  const ch = byId[id]
                  if (!ch) return null
                  return (
                    <div className="portrait-wrap portrait-wrap-side" key={id} aria-hidden>
                      <div className="portrait-frame portrait-frame-body">
                        <SkinPortrait character={ch} consent={consent} size={160} />
                      </div>
                      <div className="portrait-name">{ch.displayName}</div>
                    </div>
                  )
                })}
            </div>
          ) : (
            <div key={bgKey} className="scene-caption">{SCENE_LABEL_RU[bgKey] || bgKey}</div>
          )}
        </div>

        {node.type === 'choice' ? (
          <div className="stage-bottom">
            {rawText ? (
              <DialogueBox name={name || ''} text={text} inputSuspended={historyOpen} />
            ) : null}
            <ChoiceList key={state.nodeId} options={choiceViews} onChoose={choose} inputSuspended={historyOpen} />
          </div>
        ) : (
          <div className="stage-bottom">
            <DialogueBox
              name={name || ''}
              text={text}
              showContinue={node.type === 'say'}
              onContinue={advanceDialogue}
              inputSuspended={historyOpen}
            />
          </div>
        )}
      </div>
    </div>
  )
}
