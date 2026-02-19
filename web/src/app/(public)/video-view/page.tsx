"use client";

import { useState, useEffect, useRef } from "react";
import {
  Card,
  Space,
  Typography,
  Button,
  Spin,
  message,
  Tag,
  Modal,
  Collapse,
  List,
  Alert,
} from "antd";
import {
  PlayCircleOutlined,
  FileOutlined,
  ReloadOutlined,
  DownloadOutlined,
  ScissorOutlined,
  LoadingOutlined,
} from "@ant-design/icons";

const { Title, Text } = Typography;
const { Panel } = Collapse;

// Типы данных
interface VideoFile {
  name: string;
  path: string;
  size: number;
  sizeFormatted: string;
  createdAt: string;
  modifiedAt: string;
}

interface IResultClip {
  id: string;
  start: number;
  end: number;
  title: string;
  description: string;
  confidence: number;
}

interface ClipFile {
  name: string;
  path: string;
  size: number;
  sizeFormatted: string;
  index: number;
  videoName: string;
  meta: IResultClip; // метаданные инцидента
}

interface ApiResponse<T> {
  success: boolean;
  processingStatus: boolean;
  data?: T;
  error?: string;
  count?: number;
  timestamp: string;
}

const API_BASE_URL = `${process.env.NEXT_PUBLIC_API_BASE_URL || "http://45.80.129.31:3001"}/video-viewer`;

export default function VideosPage() {
  const [messageApi, contextHolder] = message.useMessage();

  const [videos, setVideos] = useState<VideoFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [clipsMap, setClipsMap] = useState<Record<string, ClipFile[]>>({});
  const [clipsProcessing, setClipsProcessing] = useState<
    Record<string, boolean>
  >({});
  const [loadingClips, setLoadingClips] = useState<Record<string, boolean>>({});

  const [selectedVideo, setSelectedVideo] = useState<VideoFile | null>(null);
  const [selectedClip, setSelectedClip] = useState<ClipFile | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [modalType, setModalType] = useState<"video" | "clip">("video");
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    fetchVideos();
  }, []);

  // Автоматический опрос каждые 3 секунды для видео в обработке
  useEffect(() => {
    const pollProcessingVideos = () => {
      videos.forEach((video) => {
        // Проверяем, что видео в обработке и не идёт фоновая загрузка
        if (clipsProcessing[video.name] && !loadingClips[video.name]) {
          fetchClips(video.name, true); // true — фоновый режим (без спиннера)
        }
      });
    };

    const intervalId = setInterval(pollProcessingVideos, 5000);
    return () => clearInterval(intervalId);
  }, [videos, clipsProcessing, loadingClips]);

  const fetchVideos = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/list`);
      const data: ApiResponse<VideoFile[]> = await response.json();

      if (data.success) {
        setVideos(data.data || []);
        if (data.data) {
          data.data.forEach((video) => fetchClips(video.name, false));
        }
      } else {
        messageApi.error(data.error || "Ошибка при загрузке видео");
      }
    } catch (error) {
      messageApi.error("Не удалось загрузить список видео");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const fetchClips = async (videoName: string, isBackground = false) => {
    // Для фоновых запросов не показываем спиннер, но блокируем повторные вызовы через loadingClips
    if (!isBackground) {
      setLoadingClips((prev) => ({ ...prev, [videoName]: true }));
    }

    try {
      const response = await fetch(
        `${API_BASE_URL}/clips/${encodeURIComponent(videoName)}`,
      );
      const data: ApiResponse<ClipFile[]> = await response.json();

      if (data.success) {
        // Обновляем список клипов, сохраняя старые объекты и добавляя только новые
        setClipsMap((prev) => {
          const existingClips = prev[videoName] || [];
          const newClips = data.data || [];

          // Создаём Map на основе существующих клипов (ключ — имя файла)
          const clipsMapByName = new Map<string, ClipFile>();
          existingClips.forEach((clip) => clipsMapByName.set(clip.name, clip));

          // Добавляем новые клипы, которых ещё не было
          newClips.forEach((clip) => {
            if (!clipsMapByName.has(clip.name)) {
              clipsMapByName.set(clip.name, clip);
            }
          });

          // Преобразуем обратно в массив и сортируем по индексу
          const mergedClips = Array.from(clipsMapByName.values()).sort(
            (a, b) => a.index - b.index,
          );

          return {
            ...prev,
            [videoName]: mergedClips,
          };
        });

        setClipsProcessing((prev) => ({
          ...prev,
          [videoName]: data.processingStatus,
        }));
      }
    } catch (error) {
      console.error(`Ошибка при загрузке клипов для ${videoName}:`, error);
    } finally {
      if (!isBackground) {
        setLoadingClips((prev) => ({ ...prev, [videoName]: false }));
      }
      // В фоновом режиме не сбрасываем loadingClips, чтобы не запускать новые фоновые запросы до завершения текущего
      // Но при этом фоновый запрос всё равно держит loadingClips[videoName] = true, что блокирует следующие.
      // Нам нужно, чтобы после фонового запроса loadingClips снова стало false, чтобы интервал мог запустить следующий.
      // Поэтому для фоновых тоже нужно сбрасывать loadingClips.
      if (isBackground) {
        setLoadingClips((prev) => ({ ...prev, [videoName]: false }));
      }
    }
  };

  const handleVideoClick = (video: VideoFile) => {
    setSelectedVideo(video);
    setSelectedClip(null);
    setModalType("video");
    setModalVisible(true);
    fetchClips(video.name, false); // явная загрузка со спиннером
  };

  const handleClipClick = (clip: ClipFile, video: VideoFile) => {
    setSelectedVideo(video);
    setSelectedClip(clip);
    setModalType("clip");
    setModalVisible(true);
  };

  const handleModalClose = () => {
    setModalVisible(false);
    if (videoRef.current) {
      videoRef.current.pause();
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString("ru-RU", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Форматирование времени из секунд в MM:SS или HH:MM:SS
  const formatTime = (seconds: number): string => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    if (hrs > 0) {
      return `${hrs.toString().padStart(2, "0")}:${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
    }
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const getVideoSource = () => {
    if (modalType === "video" && selectedVideo) {
      return `${API_BASE_URL}/stream/${encodeURIComponent(selectedVideo.name)}`;
    } else if (modalType === "clip" && selectedClip) {
      return `${API_BASE_URL}${selectedClip.path}`;
    }
    return "";
  };

  const getModalTitle = () => {
    if (modalType === "video" && selectedVideo) {
      return selectedVideo.name;
    } else if (modalType === "clip" && selectedClip) {
      return `Клип ${selectedClip.index}: ${selectedClip.name}`;
    }
    return "";
  };

  return (
    <>
      {contextHolder}
      <div style={{ padding: "24px", maxWidth: "1200px", margin: "0 auto" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "24px",
          }}
        >
          <Title level={2}>
            <Space>
              <PlayCircleOutlined />
              Видеофайлы
            </Space>
          </Title>
          <Button icon={<ReloadOutlined />} onClick={fetchVideos}>
            Обновить
          </Button>
        </div>

        <Spin spinning={loading}>
          {videos.length === 0 ? (
            <Card>
              <Text type="secondary">Нет видеофайлов</Text>
            </Card>
          ) : (
            <div
              style={{ display: "flex", flexDirection: "column", gap: "16px" }}
            >
              {videos.map((video) => {
                const clips = clipsMap[video.name] || [];
                const hasClips = clips.length > 0;
                const processing = clipsProcessing[video.name];
                const loadingClipsForVideo = loadingClips[video.name] || false;

                const showCollapse =
                  loadingClipsForVideo ||
                  (processing === false && hasClips) ||
                  (processing === true && hasClips);

                const showProcessingWithoutClips =
                  processing === true && !hasClips && !loadingClipsForVideo;

                const showNoIncidents =
                  processing === false && !hasClips && !loadingClipsForVideo;

                return (
                  <Card key={video.name} hoverable bodyStyle={{ padding: 16 }}>
                    <div style={{ display: "flex", gap: 16 }}>
                      {/* Левая часть — обложка */}
                      <div
                        style={{
                          width: 160,
                          height: 120,
                          background: "#f0f2f5",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          cursor: "pointer",
                          position: "relative",
                          flexShrink: 0,
                        }}
                        onClick={() => handleVideoClick(video)}
                      >
                        <PlayCircleOutlined
                          style={{ fontSize: 48, color: "#1890ff" }}
                        />
                        {(processing === true || hasClips) && (
                          <Tag
                            color={processing === true ? "orange" : "green"}
                            style={{
                              position: "absolute",
                              top: 8,
                              right: 8,
                              margin: 0,
                            }}
                          >
                            {processing === true
                              ? "В обработке"
                              : `${clips.length} инцидентов`}
                          </Tag>
                        )}
                      </div>

                      {/* Правая часть — информация и коллапс */}
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ marginBottom: 8 }}>
                          <Text strong ellipsis style={{ fontSize: 16 }}>
                            {video.name}
                          </Text>
                        </div>

                        <Space wrap style={{ marginBottom: 8 }}>
                          <Tag icon={<FileOutlined />} color="blue">
                            {video.sizeFormatted}
                          </Tag>
                          {(processing === true || hasClips) && (
                            <Tag
                              icon={
                                processing === true ? (
                                  <LoadingOutlined />
                                ) : (
                                  <ScissorOutlined />
                                )
                              }
                              color={processing === true ? "orange" : "green"}
                            >
                              {processing === true
                                ? "Обработка"
                                : `${clips.length} инцидентов`}
                            </Tag>
                          )}
                        </Space>

                        <div style={{ marginBottom: 8 }}>
                          <Text type="secondary" style={{ fontSize: 12 }}>
                            {formatDate(video.modifiedAt)}
                          </Text>
                        </div>

                        {/* Блок под мета-информацией */}
                        {showCollapse && (
                          <div style={{ marginTop: 8 }}>
                            <Collapse
                              size="small"
                              bordered={false}
                              style={{ background: "transparent" }}
                            >
                              <Panel
                                header={
                                  <Space>
                                    {loadingClipsForVideo &&
                                      clips.length === 0 && <LoadingOutlined />}
                                    {/*{processing === true &&*/}
                                    {/*  hasClips &&*/}
                                    {/*  !loadingClipsForVideo && (*/}
                                    {/*    <LoadingOutlined />*/}
                                    {/*  )}*/}
                                    <Text type="secondary">
                                      {loadingClipsForVideo &&
                                      clips.length === 0
                                        ? "Загрузка..."
                                        : processing === true && hasClips
                                          ? `Найдено инцидентов (${clips.length})`
                                          : `Найдено инцидентов (${clips.length})`}
                                    </Text>
                                  </Space>
                                }
                                key="1"
                              >
                                {/* Спиннер показываем только при первой загрузке (когда клипов ещё нет) */}
                                {loadingClipsForVideo && clips.length === 0 ? (
                                  <div
                                    style={{
                                      textAlign: "center",
                                      padding: 8,
                                    }}
                                  >
                                    <Spin />
                                  </div>
                                ) : (
                                  <>
                                    {(() => {
                                      if (
                                        loadingClipsForVideo &&
                                        clips.length > 0
                                      ) {
                                        // Фоновая загрузка — показываем список и маленький индикатор
                                        return (
                                          <>
                                            <List
                                              size="small"
                                              dataSource={clips}
                                              renderItem={(clip) => (
                                                <List.Item
                                                  key={clip.name}
                                                  style={{
                                                    padding: "4px 0",
                                                    cursor: "pointer",
                                                    borderBottom:
                                                      "1px solid #f0f0f0",
                                                  }}
                                                  onClick={() =>
                                                    handleClipClick(clip, video)
                                                  }
                                                >
                                                  <Space
                                                    orientation="vertical"
                                                    size={2}
                                                    style={{ width: "100%" }}
                                                  >
                                                    <Space
                                                      align="center"
                                                      style={{
                                                        width: "100%",
                                                        justifyContent:
                                                          "space-between",
                                                      }}
                                                    >
                                                      <Space>
                                                        <PlayCircleOutlined
                                                          style={{
                                                            color: "#52c41a",
                                                            fontSize: 14,
                                                          }}
                                                        />
                                                        <Text strong>
                                                          {clip.meta?.title ||
                                                            `Клип ${clip.index}`}
                                                        </Text>
                                                      </Space>
                                                      <Space size={4}>
                                                        {clip.meta
                                                          ?.confidence !==
                                                          undefined && (
                                                          <Tag color="gold">
                                                            {Math.round(
                                                              clip.meta
                                                                .confidence *
                                                                100,
                                                            )}
                                                            %
                                                          </Tag>
                                                        )}
                                                        <Tag color="blue">
                                                          {clip.sizeFormatted}
                                                        </Tag>
                                                      </Space>
                                                    </Space>
                                                    {clip.meta && (
                                                      <div
                                                        style={{
                                                          fontSize: 14,
                                                          color: "#8c8c8c",
                                                          paddingLeft: 22,
                                                          whiteSpace: "normal",
                                                          wordBreak:
                                                            "break-word",
                                                        }}
                                                      >
                                                        {formatTime(
                                                          clip.meta.start,
                                                        )}{" "}
                                                        —{" "}
                                                        {formatTime(
                                                          clip.meta.end,
                                                        )}
                                                        {clip.meta
                                                          .description && (
                                                          <span>
                                                            {" "}
                                                            •{" "}
                                                            {
                                                              clip.meta
                                                                .description
                                                            }
                                                          </span>
                                                        )}
                                                      </div>
                                                    )}
                                                  </Space>
                                                </List.Item>
                                              )}
                                            />
                                            <div
                                              style={{
                                                marginTop: 8,
                                                textAlign: "center",
                                              }}
                                            >
                                              <Text type="secondary" italic>
                                                <LoadingOutlined />{" "}
                                                Обновление...
                                              </Text>
                                            </div>
                                          </>
                                        );
                                      }
                                      if (processing === true && hasClips) {
                                        return (
                                          <>
                                            <List
                                              size="small"
                                              dataSource={clips}
                                              renderItem={(clip) => (
                                                <List.Item
                                                  key={clip.name}
                                                  style={{
                                                    padding: "4px 0",
                                                    cursor: "pointer",
                                                    borderBottom:
                                                      "1px solid #f0f0f0",
                                                  }}
                                                  onClick={() =>
                                                    handleClipClick(clip, video)
                                                  }
                                                >
                                                  <Space
                                                    orientation="vertical"
                                                    size={2}
                                                    style={{ width: "100%" }}
                                                  >
                                                    <Space
                                                      align="center"
                                                      style={{
                                                        width: "100%",
                                                        justifyContent:
                                                          "space-between",
                                                      }}
                                                    >
                                                      <Space>
                                                        <PlayCircleOutlined
                                                          style={{
                                                            color: "#52c41a",
                                                            fontSize: 14,
                                                          }}
                                                        />
                                                        <Text strong>
                                                          {clip.meta?.title ||
                                                            `Клип ${clip.index}`}
                                                        </Text>
                                                      </Space>
                                                      <Space size={4}>
                                                        {clip.meta
                                                          ?.confidence !==
                                                          undefined && (
                                                          <Tag color="gold">
                                                            {Math.round(
                                                              clip.meta
                                                                .confidence *
                                                                100,
                                                            )}
                                                            %
                                                          </Tag>
                                                        )}
                                                        <Tag color="blue">
                                                          {clip.sizeFormatted}
                                                        </Tag>
                                                      </Space>
                                                    </Space>
                                                    {clip.meta && (
                                                      <div
                                                        style={{
                                                          fontSize: 14,
                                                          color: "#8c8c8c",
                                                          paddingLeft: 22,
                                                          whiteSpace: "normal",
                                                          wordBreak:
                                                            "break-word",
                                                        }}
                                                      >
                                                        {formatTime(
                                                          clip.meta.start,
                                                        )}{" "}
                                                        —{" "}
                                                        {formatTime(
                                                          clip.meta.end,
                                                        )}
                                                        {clip.meta
                                                          .description && (
                                                          <span>
                                                            {" "}
                                                            •{" "}
                                                            {
                                                              clip.meta
                                                                .description
                                                            }
                                                          </span>
                                                        )}
                                                      </div>
                                                    )}
                                                  </Space>
                                                </List.Item>
                                              )}
                                            />
                                            <div
                                              style={{
                                                marginTop: 8,
                                                textAlign: "center",
                                              }}
                                            >
                                              <Text type="secondary" italic>
                                                <LoadingOutlined /> Идёт
                                                обработка, новые инциденты могут
                                                появиться позже.
                                              </Text>
                                            </div>
                                          </>
                                        );
                                      }
                                      if (processing === false && hasClips) {
                                        return (
                                          <List
                                            size="small"
                                            dataSource={clips}
                                            renderItem={(clip) => (
                                              <List.Item
                                                key={clip.name}
                                                style={{
                                                  padding: "4px 0",
                                                  cursor: "pointer",
                                                  borderBottom:
                                                    "1px solid #f0f0f0",
                                                }}
                                                onClick={() =>
                                                  handleClipClick(clip, video)
                                                }
                                              >
                                                <Space
                                                  orientation="vertical"
                                                  size={2}
                                                  style={{ width: "100%" }}
                                                >
                                                  <Space
                                                    align="center"
                                                    style={{
                                                      width: "100%",
                                                      justifyContent:
                                                        "space-between",
                                                    }}
                                                  >
                                                    <Space>
                                                      <PlayCircleOutlined
                                                        style={{
                                                          color: "#52c41a",
                                                          fontSize: 14,
                                                        }}
                                                      />
                                                      <Text strong>
                                                        {clip.meta?.title ||
                                                          `Клип ${clip.index}`}
                                                      </Text>
                                                    </Space>
                                                    <Space size={4}>
                                                      {clip.meta?.confidence !==
                                                        undefined && (
                                                        <Tag color="gold">
                                                          {Math.round(
                                                            clip.meta
                                                              .confidence * 100,
                                                          )}
                                                          %
                                                        </Tag>
                                                      )}
                                                      <Tag color="blue">
                                                        {clip.sizeFormatted}
                                                      </Tag>
                                                    </Space>
                                                  </Space>
                                                  {clip.meta && (
                                                    <div
                                                      style={{
                                                        fontSize: 14,
                                                        color: "#8c8c8c",
                                                        paddingLeft: 22,
                                                        whiteSpace: "normal",
                                                        wordBreak: "break-word",
                                                      }}
                                                    >
                                                      {formatTime(
                                                        clip.meta.start,
                                                      )}{" "}
                                                      —{" "}
                                                      {formatTime(
                                                        clip.meta.end,
                                                      )}
                                                      {clip.meta
                                                        .description && (
                                                        <span>
                                                          {" "}
                                                          •{" "}
                                                          {
                                                            clip.meta
                                                              .description
                                                          }
                                                        </span>
                                                      )}
                                                    </div>
                                                  )}
                                                </Space>
                                              </List.Item>
                                            )}
                                          />
                                        );
                                      }
                                      return null;
                                    })()}
                                  </>
                                )}
                              </Panel>
                            </Collapse>
                          </div>
                        )}

                        {showProcessingWithoutClips && (
                          <div
                            style={{
                              marginTop: 8,
                              textAlign: "center",
                              padding: 8,
                              background: "#fafafa",
                              borderRadius: 4,
                            }}
                          >
                            <Space>
                              <LoadingOutlined />
                              <Text type="secondary">Обработка...</Text>
                            </Space>
                          </div>
                        )}

                        {showNoIncidents && (
                          <div
                            style={{
                              marginTop: 8,
                              textAlign: "center",
                              padding: 8,
                              background: "#fafafa",
                              borderRadius: 4,
                            }}
                          >
                            <Text type="secondary">Инцидентов не найдено</Text>
                          </div>
                        )}
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </Spin>

        <Modal
          title={
            <Space>
              <PlayCircleOutlined />
              {getModalTitle()}
            </Space>
          }
          open={modalVisible}
          onCancel={handleModalClose}
          footer={null}
          width={800}
          destroyOnHidden={true}
        >
          {(selectedVideo || selectedClip) && (
            <div>
              <div style={{ marginBottom: "16px" }}>
                <video
                  ref={videoRef}
                  controls
                  autoPlay
                  style={{
                    width: "100%",
                    maxHeight: "400px",
                    background: "#000",
                  }}
                  crossOrigin="anonymous"
                  key={getVideoSource()}
                >
                  <source src={getVideoSource()} type="video/mp4" />
                  Ваш браузер не поддерживает видео тег.
                </video>
              </div>

              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <Space>
                  {modalType === "video" && selectedVideo && (
                    <>
                      <Tag color="blue">{selectedVideo.sizeFormatted}</Tag>
                      <Text type="secondary">
                        {formatDate(selectedVideo.modifiedAt)}
                      </Text>
                    </>
                  )}
                  {modalType === "clip" && selectedClip && (
                    <>
                      <Tag color="green">{selectedClip.sizeFormatted}</Tag>
                      <Text type="secondary">Клип {selectedClip.index}</Text>
                    </>
                  )}
                </Space>
                <Button
                  type="primary"
                  icon={<DownloadOutlined />}
                  href={getVideoSource()}
                  target="_blank"
                >
                  Скачать.
                </Button>
              </div>

              {modalType === "video" &&
                selectedVideo &&
                clipsProcessing[selectedVideo.name] === true && (
                  <Alert
                    message="Файл в обработке"
                    description="Идет поиск инцидентов...сервер трудится как может"
                    type="info"
                    showIcon
                    style={{ marginTop: 16 }}
                  />
                )}
            </div>
          )}
        </Modal>
      </div>
    </>
  );
}
