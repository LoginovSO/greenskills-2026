import VideoUploadForm from "../../components/VideoUploadForm";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: {
    template: "%s | Страница загрузки видео",
    default: "Страница загрузки видео",
  },
  description:
    "Страница загрузки видео для анализа с помощью сервиса видеоаналитики",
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
};

export default function Home() {
  return <VideoUploadForm />;
}
