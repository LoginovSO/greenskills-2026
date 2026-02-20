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
![Pipeline](./schema.png)


## Вход
json
{"userSearch": "найди дтп"}

  
## Выход
/output
 ├── clip_001.mp4
 └── highlights.json

## Запуск сервиса

### 1. Поднять Qwen-VL (vLLM)

Запуск inference-сервера с OpenAI-совместимым API:


docker run --gpus all -p 8000:8000 \
  -v ~/.cache/huggingface:/root/.cache/huggingface \
  vllm/vllm-openai:latest \
  --model Qwen/Qwen3.5-VL-8B-Instruct

### 2. Запустить сервис
docker compose up --build





