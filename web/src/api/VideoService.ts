import { apiClient } from "./ApiClient";

export interface VideoUploadParams {
  [key: string]: string;
}

export interface VideoUploadResponse {
  success: boolean;
  message: string;
  data?: {
    videoId?: string;
    url?: string;
    filename?: string;
    size?: number;
    duration?: number;
    thumbnail?: string;
  };
}

export interface VideoProcessingStatus {
  status: "pending" | "processing" | "completed" | "failed";
  progress?: number;
  result?: {
    videoId: string;
    url: string;
    thumbnail?: string;
    duration?: number;
    resolution?: string;
  };
  error?: string;
}

export interface VideoInfo {
  id: string;
  filename: string;
  size: number;
  uploadedAt: string;
  status: string;
  url?: string;
  thumbnail?: string;
  duration?: number;
  resolution?: string;
  format?: string;
}

export interface VideoHistoryResponse {
  videos: VideoInfo[];
  total: number;
  page: number;
  totalPages: number;
}

export class VideoService {
  /**
   * Загрузка MP4 видеофайла
   * @param file - MP4 файл для загрузки
   * @param params - Дополнительные параметры (например, title, description, projectId)
   */
  static async uploadVideo(
    file: File,
    userSearch: string = "",
    params?: VideoUploadParams,
  ): Promise<VideoUploadResponse> {
    // Проверка типа файла
    if (
      !file.type.includes("mp4") &&
      !file.name.toLowerCase().endsWith(".mp4")
    ) {
      throw new Error("Пожалуйста, выберите MP4 файл");
    }

    const formData = new FormData();
    formData.append("video", file);
    formData.append("userSearch", userSearch);

    // Добавляем дополнительные параметры в FormData
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        formData.append(key, value);
      });
    }

    return apiClient.post("/upload/video", formData, {
      // headers: {
      //   "Content-Type": "multipart/form-data", // закомментировано, т.к. ApiClient сам обработает FormData
      // },
    });
  }

  /**
   * Удаление видео
   * @param videoId - ID видео
   */
  static async deleteVideo(
    videoId: string,
  ): Promise<{ success: boolean; message: string }> {
    return apiClient.delete(`/videos/${videoId}`);
  }

  /**
   * Получение миниатюры видео
   * @param videoId - ID видео
   */
  static async getVideoThumbnail(videoId: string): Promise<Blob> {
    return apiClient.get(`/videos/${videoId}/thumbnail`, {
      responseType: "blob",
    } as any);
  }
}
