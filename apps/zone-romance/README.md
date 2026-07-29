# The Zone Romance — «Зона: Сердце Бездны»

Браузерный визуальный новелл про сообщество **The Zone** (PepeLand / проект «Бездна»).

Fan work, not affiliated with Mojang, Microsoft, or PWGood.

## Run

```bash
cd apps/zone-romance
npm install
npm run dev
```

Open the printed local URL. Enter a nickname → play.

Local preview after build: [http://127.0.0.1:8080/](http://127.0.0.1:8080/)

Keep it up (restart loop, **one instance** — `flock` on `/tmp/zone-romance-serve.lock`):

```bash
cd apps/zone-romance
npm run build   # once after pull
npm run serve:8080
```

Phone: open the same URL in mobile Safari/Chrome. Add to Home Screen uses `manifest.webmanifest`. Portrait-first; landscape hides portraits to keep choices tappable.

Or in background: `nohup npm run serve:8080 > /tmp/zone-romance-serve.log 2>&1 &`

Health + auto-restart (cron every minute, adjust path to your checkout):

`* * * * * cd /path/to/blebelezone/apps/zone-romance && npm run ensure:serve`

```bash
npm run healthcheck
npm run ensure:serve
```

systemd (optional): copy `scripts/zone-romance.service` → `/etc/systemd/system/`, then `systemctl enable --now zone-romance`.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run build` | Production build |
| `npm run preview` | Serve `dist/` (vite) |
| `npm run serve:8080` | Production loop on :8080 (node static) |
| `npm run healthcheck` | HTTP smoke test |
| `npm run ensure:serve` | Start server if health fails |
| `npm test` | Unit tests |
| `npm run e2e:walk` | Episode graph walk ep1→ep5 |
| `npm run validate:story` | Story + cast invariants |
| `npm run assert:good-no-romance` | Good romance lock |

## Ship-1 content

- 5 episodes + romance endings for **19** characters (full arcs + crush routes)
- GoodGameIsGood is mentor-only (`romanceEligible: false`); BadChatIsBot and alter-Nektor are non-romance
- Skins via [mc-heads.net](https://mc-heads.net) when consent=`approved`
- Painted 16:9 scene plates in `public/assets/bg/*.jpg`
- BGM: mood loops in `public/audio/bgm-*.ogg` — see `public/audio/license.json` (all CC0)

## Notes

Former “deferred” deep routes (Noxikly / Nektor / Salt / vasikir) are now in the main game.