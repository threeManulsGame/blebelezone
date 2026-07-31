# Discord messages — The Zone

Экспорт текстовых сообщений Discord-сервера **The Zone**, разложенный по папкам каналов.

## Структура

```
discord-export/
└── the-zone/
    ├── README_FOR_AGENTS.md   # с чего начать
    ├── VERIFICATION.md        # проверка полноты дампа
    ├── **/*.jsonl             # сырой экспорт (по каналам)
    └── READABLE/              # читаемые .txt и сводки по годам
        ├── INDEX.md
        ├── YEAR_2024.md … YEAR_2026.md
        └── <категория>/<канал>.txt
```

Только текст; вложения — имена файлов без бинарников.
