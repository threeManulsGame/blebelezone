# Verification report — The Zone export

Generated: 2026-07-28T11:08:38.352188Z

## Completeness (live Discord vs local)

- Live channels/threads discovered: **278**
- Local JSONL files: **278**
- Missing channels: **0**
- Extra local channels: **0**
- Spot-check oldest/newest message IDs on largest text channels: **match**
- Full recount on medium channels (≤3000 msgs): see live verify log — expected all match

## Volume

- Total messages: **76402**
- Human (non-bot): **75774**
- Empty content (~attachments/system): ~4.5%

## Date coverage

- Earliest message: **2024-09-09** (server itself created ~then; no Discord history before guild birth)
- Latest message: **2026-07-28**
- By year: 2024=2888, 2025=57325, 2026=16189
- Human messages in 2024: **2846**

## Agent-friendly layout

| Path | Purpose |
|---|---|
| `README_FOR_AGENTS.md` | start here |
| `READABLE/INDEX.md` | TOC of all channels |
| `READABLE/YEAR_2024.md` | all 2024 messages in one file |
| `READABLE/YEAR_2025.md` | all 2025 messages |
| `READABLE/YEAR_2026.md` | all 2026 messages |
| `READABLE/ALL_CHANNELS.md` | everything in one file (~7.7MB) |
| `READABLE/**/*.txt` | per-channel readable |
| `**/*.jsonl` | structured raw |
| `manifest.json` | export metadata |

## Limits / honesty

- Attachment **files** were not downloaded (by design).
- Archived threads beyond first 100 per channel may be incomplete if Discord has more.
- Messages Discord deleted / bot cannot see are not present.
- There are **no messages before 2024-09-09** because the guild history starts then (not a scrape gap).
