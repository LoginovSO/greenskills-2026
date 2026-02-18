# NextJS Dockerfile с Node.js 22 (последняя LTS)
FROM node:22-alpine AS base

# Устанавливаем зависимости
FROM base AS deps
WORKDIR /app

# Копируем package файлы
COPY package.json package-lock.json* ./

# Устанавливаем зависимости через npm
RUN npm ci

# Сборка приложения
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Отключаем телеметрию Next.js
ENV NEXT_TELEMETRY_DISABLED 1

# Сборка приложения
RUN npm run build

# Продакшн стадия
FROM base AS runner
WORKDIR /app

ENV NODE_ENV production
ENV NEXT_TELEMETRY_DISABLED 1

# Создаем пользователя без прав
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# Копируем публичные файлы
COPY --from=builder /app/public ./public

# Устанавливаем права на папку .next
RUN mkdir .next
RUN chown nextjs:nodejs .next

# Копируем собранное приложение (standalone)
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

# Переключаемся на пользователя nextjs
USER nextjs

# Открываем порт
EXPOSE 3000

ENV PORT 3000

# Запускаем приложение
CMD ["node", "server.js"]