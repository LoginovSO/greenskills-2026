import { cookies } from "next/dist/server/request/cookies";

export class ApiError extends Error {
  constructor(
    message: string,
    public status?: number,
    public data?: any,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

interface IRequestConfig extends RequestInit {
  skipAuth?: boolean;
  retryCount?: number;
}

export class ApiClient {
  private baseUrl: string;

  constructor(baseUrl?: string) {
    this.baseUrl =
      baseUrl ||
      process.env.NEXT_PUBLIC_API_BASE_URL ||
      "http://45.80.129.31:3001";

    console.log("baseUrl", this.baseUrl);
  }

  private static async getServerAccessToken(): Promise<string | null> {
    try {
      const cookieStore = await cookies();
      const token = cookieStore.get("access_token")?.value;
      return token || null;
    } catch (error) {
      console.error("Error getting server access token:", error);
      return null;
    }
  }

  private async request<T>(
    endpoint: string,
    config: IRequestConfig = {},
  ): Promise<T> {
    // Определяем, где выполняется код (клиент/сервер)
    const isServer = typeof window === "undefined";

    let accessToken: string | null = null;

    const url = `${this.baseUrl}${endpoint}`;
    console.log("Request URL:", url);

    // ДЕБАГ: Проверяем условия
    console.log("DEBUG - accessToken:", accessToken);
    console.log("DEBUG - config.skipAuth:", config.skipAuth);
    console.log("DEBUG - Should add auth?", accessToken && !config.skipAuth);

    // Создаем объект заголовков
    const headers: Record<string, string> = {};

    // Добавляем Authorization только если есть токен И не пропущена аутентификация
    if (accessToken && !config.skipAuth) {
      headers["Authorization"] = `Bearer ${accessToken}`;
      console.log(
        "DEBUG - Authorization header added:",
        headers["Authorization"].substring(0, 50) + "...",
      );
    }

    console.log("DEBUG - Headers before merging:", headers);
    console.log("DEBUG - Config headers:", config.headers);

    // Объединяем заголовки
    const requestConfig: IRequestConfig = {
      ...config,
      headers: {
        ...headers,
        ...config.headers, // config.headers может перезаписать наши заголовки!
      },
    };

    console.log("Final headers before fetch:", requestConfig.headers);

    // Только на клиенте добавляем credentials
    if (!isServer) {
      requestConfig.credentials = "include";
    }

    const response = await fetch(url, {
      ...requestConfig,
      // credentials: "include", // Если нужно отправлять cookies
    });

    if (!response.ok) {
      console.log(response);

      let errorMessage = "Произошла ошибка";
      let errorData = null;

      try {
        errorData = await response.json();
        errorMessage = errorData.message || errorData.error || errorMessage;
        console.log(errorData.message);
      } catch {
        errorMessage = `HTTP Error: ${response.status} ${response.statusText}`;
      }

      throw new ApiError(errorMessage, response.status, errorData);
    }

    return response.json();
  }

  async get<T>(endpoint: string, options?: RequestInit): Promise<T> {
    return this.request<T>(endpoint, {
      ...options,
      method: "GET",
    });
  }

  async post<T>(
    endpoint: string,
    data?: any,
    options?: RequestInit,
  ): Promise<T> {
    const isFormData = data instanceof FormData;

    const headers: Record<string, string> = {};

    // Для FormData не устанавливаем Content-Type - браузер сделает это сам
    if (!isFormData && data) {
      headers["Content-Type"] = "application/json";
    }

    return this.request<T>(endpoint, {
      ...options,
      method: "POST",
      body: isFormData ? data : data ? JSON.stringify(data) : undefined,
      headers: {
        ...headers,
        ...options?.headers,
      },
    });
  }

  async put<T>(
    endpoint: string,
    data?: any,
    options?: RequestInit,
  ): Promise<T> {
    const isFormData = data instanceof FormData;

    const headers: Record<string, string> = {};

    // Для FormData не устанавливаем Content-Type - браузер сделает это сам
    if (!isFormData && data) {
      headers["Content-Type"] = "application/json";
    }

    return this.request<T>(endpoint, {
      ...options,
      method: "PUT",
      body: isFormData ? data : data ? JSON.stringify(data) : undefined,
      headers: {
        ...headers,
        ...options?.headers,
      },
    });
  }

  async delete<T>(endpoint: string, options?: RequestInit): Promise<T> {
    return this.request<T>(endpoint, {
      ...options,
      method: "DELETE",
      ...options,
    });
  }
}

// Экспортируем инстанс для использования по умолчанию
export const apiClient = new ApiClient();
