# Consent matrix — The Zone Romance

Fan VN for The Zone community. Likeness uses Minecraft skins + community nicknames.

| Status | Meaning |
| --- | --- |
| `approved` | Public nick + live skin OK |
| `pending` | Placeholder / silhouette only |
| `blocked` | Omit identifiable likeness |
| `fictionalize` | Display alias, no live skin |

Ship-1 default: community-commissioned build by request of the project owner; cast entries start as `approved` so skins work. Individual opt-out → flip to `blocked` or `fictionalize` in `public/data/consent.json` and rebuild.

Outreach template (Discord):

> Привет! Делаем браузерный VN «Зона: Сердце Бездны» про наше комьюнити. Можно ли использовать твой ник и скин Minecraft в игре (диалоги/портрет)? Романтика: [да/нет/только дружба]. Отзыв в любой момент — уберём.

Revocation: set status ≠ `approved`, remove from deep routes if needed.
