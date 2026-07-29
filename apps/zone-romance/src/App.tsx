import { useEffect } from 'react'
import { useGameStore, interpolate } from './state/gameStore'
import { PlayStage } from './ui/PlayStage'
import { unlockAudio, playBgm, stopBgm } from './audio/howlerBus'
import { CAMPAIGN_BGM } from './lib/skinUrl'
import type { PlayerGender } from './story/schema'
import './styles/tokens.css'
import './App.css'

export default function App() {
  const screen = useGameStore((s) => s.screen)
  const loadData = useGameStore((s) => s.loadData)
  const setNickname = useGameStore((s) => s.setNickname)
  const setPlayerGender = useGameStore((s) => s.setPlayerGender)
  const nickname = useGameStore((s) => s.nickname)
  const playerGender = useGameStore((s) => s.playerGender)
  const startNew = useGameStore((s) => s.startNew)
  const continueGame = useGameStore((s) => s.continueGame)
  const setScreen = useGameStore((s) => s.setScreen)
  const endingText = useGameStore((s) => s.endingText)
  const hasSave = useGameStore((s) => s.hasSave)
  const loadError = useGameStore((s) => s.loadError)
  const refreshHasSave = useGameStore((s) => s.refreshHasSave)

  useEffect(() => {
    void loadData()
    refreshHasSave()
  }, [loadData, refreshHasSave])

  useEffect(() => {
    if (screen === 'ending' || screen === 'credits') stopBgm()
  }, [screen])

  useEffect(() => {
    if (screen !== 'ending' && screen !== 'credits') return
    const heading = document.querySelector('.ending-shell h1, .credits-shell h1')
    if (heading instanceof HTMLElement) heading.focus()
  }, [screen])

  if (screen === 'play') return <PlayStage />

  if (screen === 'ending') {
    return (
      <main className="shell gate-shell ending-shell">
        <p className="ending-kicker">Конец маршрута</p>
        <h1 tabIndex={-1}>Финал</h1>
        <p className="ending-text">{endingText}</p>
        <button type="button" className="primary" onClick={() => setScreen('credits')}>
          Титры
        </button>
      </main>
    )
  }

  if (screen === 'credits') {
    return (
      <main className="shell gate-shell credits-shell">
        <p className="credits-kicker">The Zone</p>
        <h1 tabIndex={-1}>Зона: Сердце Бездны</h1>
        <p className="credits-lead">
          Фан-новелла для своих. Мемы, общага, склад, Бездна и люди, которых не стереть туманом.
        </p>
        <p className="credits-note">Гуд — наставник. БэдБот — друг. Остальное — на поугарать.</p>
        <p className="credits-note">Музыка — лупы под настроение локаций.</p>
        <p className="credits-thanks">
          {interpolate('Спасибо, что {g:прошёл|прошла|прошли} этот маршрут.', nickname, playerGender)}
        </p>
        <button type="button" className="primary" onClick={() => setScreen('title')}>
          На титул
        </button>
      </main>
    )
  }

  if (screen === 'nick') {
    const genders: { id: PlayerGender; label: string }[] = [
      { id: 'm', label: 'он' },
      { id: 'f', label: 'она' },
      { id: 'n', label: 'нейтрально' },
    ]
    return (
      <div className="shell gate-shell">
        <h1>Как тебя зовут?</h1>
        <p>Ник — для обращений. Ниже — как к тебе обращаться в тексте.</p>
        <input
          className="nick-input"
          value={nickname}
          maxLength={24}
          placeholder="Ник"
          onChange={(e) => setNickname(e.target.value)}
        />
        <div className="gender-row" role="group" aria-label="Обращение">
          {genders.map((g) => (
            <button
              key={g.id}
              type="button"
              className={`gender-btn ${playerGender === g.id ? 'active' : ''}`}
              aria-pressed={playerGender === g.id}
              onClick={() => setPlayerGender(g.id)}
            >
              {g.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="primary"
          disabled={!nickname.trim()}
          onClick={() => void startNew()}
        >
          Войти в Зону
        </button>
        <button type="button" className="ghost" onClick={() => setScreen('title')}>
          Назад
        </button>
      </div>
    )
  }

  return (
    <div className="shell title-shell">
      <div className="title-bg" aria-hidden />
      <div className="film-grain" aria-hidden />
      <h1 className="brand">Зона</h1>
      <h2 className="subtitle">Сердце Бездны</h2>
      <p className="tagline">
        Ромком для своих: доброе утро, спокойной ночи, складской хаос и люди, которых не стереть
        туманом.
      </p>
      {loadError ? <p className="load-error">Не удалось загрузить данные: {loadError}</p> : null}
      <div className="cta-row">
        <button
          type="button"
          className="primary"
          onClick={() => {
            unlockAudio()
            playBgm(CAMPAIGN_BGM, { muted: false, volume: 0.42 })
            setScreen('nick')
          }}
        >
          Новая игра
        </button>
        {hasSave ? (
          <button type="button" className="ghost" onClick={() => void continueGame()}>
            Продолжить
          </button>
        ) : null}
        {loadError ? (
          <button type="button" className="ghost" onClick={() => void loadData()}>
            Повторить загрузку
          </button>
        ) : null}
      </div>
    </div>
  )
}
