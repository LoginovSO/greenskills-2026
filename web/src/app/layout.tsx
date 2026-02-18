import type { Metadata } from "next";
import { AntdRegistry } from "@ant-design/nextjs-registry";
import { ConfigProvider, App } from "antd";
import theme from "../config/configThema";
import ruRU from "antd/locale/ru_RU";
import { ReactNode } from "react";

import "./globals.css";

export const metadata: Metadata = {
  title: {
    template: "%s | Сервис видеоаналитики инцидентов",
    default: "Видеоаналитика для обнаружения инцидентов",
  },
  description:
    "Автоматическое обнаружение и классификация инцидентов в видеопотоке: от ДТП до противоправных действий. Просто загрузите видео и получите детальный анализ за минуты.",
  keywords: [
    "видеоаналитика",
    "обнаружение инцидентов",
    "распознавание ДТП",
    "классификация видео",
    "анализ видеопотока",
    "безопасность",
    "мониторинг",
    "искусственный интеллект",
    "компьютерное зрение",
    "Сервис",
    "сервис",
  ],
  authors: [{ name: "Service", url: "https://example.com" }], // Добавьте URL, если есть
  openGraph: {
    title: "Сервис видеоаналитики | Обнаружение инцидентов по видео",
    description:
      "Загрузите видео и мгновенно узнайте о ДТП, противоправных действиях и других событиях. ИИ-анализ видеопотока в реальном времени.",
    type: "website",
    locale: "ru_RU",
    siteName: "Service Video Analytics",
    // Рекомендуется добавить images: [{ url: 'https://example.com/og-image.jpg' }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Сервис видеоаналитики | Обнаружение инцидентов",
    description:
      "Автоматическая классификация инцидентов в видеопотоке. Просто загрузите видео и получите анализ.",
    // images: ['https://example.com/twitter-image.jpg'], // Рекомендуется добавить изображение
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  // Добавьте verification, если нужно (яндекс вебмастер, гугл консоль)
  // verification: {
  //   yandex: 'ваш-код',
  //   google: 'ваш-код',
  // },
};
export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="ru">
      <body>
        <AntdRegistry>
          <ConfigProvider theme={theme} locale={ruRU}>
            <App>{children}</App>
          </ConfigProvider>
        </AntdRegistry>
      </body>
    </html>
  );
}
