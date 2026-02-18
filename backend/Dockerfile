# NestJS Dockerfile с Node.js 20
FROM node:20-alpine AS development

WORKDIR /usr/src/app

# Копируем файлы зависимостей
COPY package*.json ./

# Устанавливаем зависимости через npm
RUN npm install

# Копируем исходный код
COPY . .

# Сборка приложения
RUN npm run build

# Продакшн стадия
FROM node:20-alpine AS production

WORKDIR /usr/src/app

# Копируем собранное приложение
COPY --from=development /usr/src/app/dist ./dist
COPY --from=development /usr/src/app/package*.json ./

# Устанавливаем только production зависимости
RUN npm ci --only=production

# Открываем порт
EXPOSE 3001

# Запускаем приложение
CMD ["node", "dist/main"]