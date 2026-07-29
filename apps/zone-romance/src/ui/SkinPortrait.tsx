import { useEffect, useMemo, useState } from 'react'
import type { CastCharacter } from '../story/schema'
import type { ConsentStatus } from '../lib/skinUrl'
import { canShowLiveSkin } from '../lib/skinUrl'

interface Props {
  character?: CastCharacter
  consent: Record<string, ConsentStatus>
  size?: number
  /** Visual variant for twin/alter portraits */
  variant?: 'default' | 'alter'
}

function portraitCandidates(skinUsername: string, size: number, characterId?: string): string[] {
  const u = encodeURIComponent(skinUsername)
  const bodyH = Math.max(size, 220)
  const local = characterId ? [`/assets/portraits/${characterId}.png`] : []
  return [
    ...local,
    `https://mc-heads.net/body/${u}/${bodyH}`,
    `https://mc-heads.net/bust/${u}/${size}`,
    `https://mc-heads.net/avatar/${u}/${size}`,
    `https://minotar.net/body/${u}/${bodyH}.png`,
    `https://minotar.net/bust/${u}/${size}.png`,
    `https://minotar.net/helm/${u}/${size}.png`,
  ]
}

function initialOf(name: string): string {
  const t = name.trim()
  return t ? t[0]!.toUpperCase() : '?'
}

function FallbackPortrait({
  label,
  size,
  color,
  variant,
}: {
  label: string
  size: number
  color?: string
  variant?: 'default' | 'alter'
}) {
  const bg = color || '#3d6b3a'
  return (
    <div
      className={`skin-portrait skin-fallback ${variant === 'alter' ? 'skin-alter' : ''}`}
      style={{
        width: size,
        height: Math.round(size * 1.15),
        background: `linear-gradient(160deg, ${bg}cc, #0a0e14)`,
      }}
      title={label}
      aria-label={label}
    >
      <span className="skin-fallback-mark">{initialOf(label)}</span>
    </div>
  )
}

export function SkinPortrait({ character, consent, size = 220, variant = 'default' }: Props) {
  const label = character?.displayName || '?'
  const allowed = character ? canShowLiveSkin(character.id, consent) : false
  const skin = character?.skinUsername
  const isPlaceholder = !skin || /^(Steve|Alex)$/i.test(skin)
  const candidates = useMemo(
    () =>
      character && allowed && !isPlaceholder
        ? portraitCandidates(skin!, size, character.id)
        : [],
    [character, allowed, size, skin, isPlaceholder],
  )
  const [idx, setIdx] = useState(0)

  useEffect(() => {
    setIdx(0)
  }, [character?.id, character?.skinUsername, size])

  const url = candidates[idx] || null
  const painted = Boolean(url && url.includes('/assets/portraits/'))

  if (!url) {
    return (
      <FallbackPortrait
        label={label}
        size={size}
        color={character?.accentColor}
        variant={variant}
      />
    )
  }

  return (
    <img
      className={`skin-portrait ${painted ? 'skin-painted' : 'skin-pixel'} ${variant === 'alter' ? 'skin-alter' : ''}`}
      src={url}
      width={size}
      alt={label}
      loading="lazy"
      onError={() => {
        setIdx((i) => (i + 1 < candidates.length ? i + 1 : candidates.length))
      }}
    />
  )
}
