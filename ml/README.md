# Video Incident Detection

AI-система для автоматического поиска инцидентов в видео и генерации хайлайтов.

## Что делает
- обнаруживает потенциальные события (ДТП, производство, драки)
- поддерживает пользовательский текстовый запрос
- определяет таймкоды инцидентов
- валидирует события через Qwen-VL
- сохраняет видео-клипы и JSON-отчёт

## Pipeline
Video → YOLO → Tracking → CLIP → Interval Aggregation → Qwen-VL → Highlights

## Вход
`userSearch.json`
```json
{"userSearch": "найди дтп"}

## Выход
/output
 ├── clip_001.mp4
 └── highlights.json