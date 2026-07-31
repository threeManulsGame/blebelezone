# blebelezone

Браузерная визуальная новелла **«Зона: Сердце Бездны»** — fan work про сообщество The Zone (PepeLand / проект «Бездна»).

Не аффилировано с Mojang, Microsoft или PWGood.

## Быстрый старт

```bash
cd apps/zone-romance
npm install
npm run dev
```

Откройте URL из терминала, введите ник и играйте.

## Проверки перед релизом

```bash
cd apps/zone-romance
npm ci
npm run verify:all
```

## Структура

| Путь | Описание |
| --- | --- |
| `apps/zone-romance/src/` | Движок, UI, состояние, сохранения |
| `apps/zone-romance/public/story/` | Эпизоды и концовки (JSON) |
| `apps/zone-romance/public/data/` | Каст и consent |
| `apps/zone-romance/public/assets/` | Фоны и портреты |
| `apps/zone-romance/public/audio/` | BGM (CC0, см. `license.json`) |
| `apps/zone-romance/docs/` | Story bible, досье персонажей |
| `discord-export/` | Экспорт сообщений Discord The Zone (по каналам) |
| `.github/workflows/` | CI |

Подробнее — в [apps/zone-romance/README.md](apps/zone-romance/README.md).
