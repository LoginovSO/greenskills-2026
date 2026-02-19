"use client";

import { useState, useEffect, useRef } from "react";
import {
  Card,
  Space,
  Typography,
  Button,
  Row,
  Col,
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

interface ClipFile {
  name: string;
  path: string;
  size: number;
  sizeFormatted: string;
  index: number;
  videoName: string;
}

interface ApiResponse<T> {
  success: boolean;
  processingStatus: boolean;
  data?: T;
  error?: string;
  count?: number;
  timestamp: string;
}

// const API_BASE_URL = "http://45.80.129.31:3001/video-viewer";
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

  // --- НОВЫЙ ЭФФЕКТ: автоматический опрос каждые 3 секунды для видео в обработке ---
  useEffect(() => {
    // Функция для опроса видео, которые находятся в обработке
    const pollProcessingVideos = () => {
      videos.forEach((video) => {
        // Если видео обрабатывается и при этом не идёт текущая загрузка клипов для него
        if (clipsProcessing[video.name] && !loadingClips[video.name]) {
          fetchClips(video.name);
        }
      });
    };

    // Запускаем интервал с частотой 3 секунды
    const intervalId = setInterval(pollProcessingVideos, 3000);

    // Очищаем интервал при размонтировании компонента
    return () => clearInterval(intervalId);
  }, [videos, clipsProcessing, loadingClips]); // добавляем loadingClips для корректной проверки

  const fetchVideos = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/list`);
      const data: ApiResponse<VideoFile[]> = await response.json();

      if (data.success) {
        setVideos(data.data || []);
        if (data.data) {
          data.data.forEach((video) => fetchClips(video.name));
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

  const fetchClips = async (videoName: string) => {
    setLoadingClips((prev) => ({ ...prev, [videoName]: true }));
    try {
      const response = await fetch(
        `${API_BASE_URL}/clips/${encodeURIComponent(videoName)}`,
      );
      const data: ApiResponse<ClipFile[]> = await response.json();

      if (data.success) {
        setClipsMap((prev) => ({ ...prev, [videoName]: data.data || [] }));
        setClipsProcessing((prev) => ({
          ...prev,
          [videoName]: data.processingStatus,
        }));
      }
    } catch (error) {
      console.error(`Ошибка при загрузке клипов для ${videoName}:`, error);
    } finally {
      setLoadingClips((prev) => ({ ...prev, [videoName]: false }));
    }
  };

  const handleVideoClick = (video: VideoFile) => {
    setSelectedVideo(video);
    setSelectedClip(null);
    setModalType("video");
    setModalVisible(true);
    // Обновляем статус обработки при открытии модального окна
    fetchClips(video.name);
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
            <Row gutter={[16, 16]}>
              {videos.map((video) => {
                const clips = clipsMap[video.name] || [];
                const hasClips = clips.length > 0;
                const processing = clipsProcessing[video.name];
                const loadingClipsForVideo = loadingClips[video.name] || false;

                // Определяем, что показывать под мета-информацией
                const showCollapse =
                  loadingClipsForVideo ||
                  (processing === false && hasClips) ||
                  (processing === true && hasClips);

                const showProcessingWithoutClips =
                  processing === true && !hasClips && !loadingClipsForVideo;

                const showNoIncidents =
                  processing === false && !hasClips && !loadingClipsForVideo;

                return (
                  <Col xs={24} sm={12} md={8} lg={6} key={video.name}>
                    <Card
                      hoverable
                      cover={
                        <div
                          style={{
                            height: "160px",
                            background: "#f0f2f5",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            cursor: "pointer",
                            position: "relative",
                          }}
                          onClick={() => handleVideoClick(video)}
                        >
                          <PlayCircleOutlined
                            style={{ fontSize: "48px", color: "#1890ff" }}
                          />
                          {/* Тег на обложке: если processing = true — оранжевый "В обработке", иначе если есть клипы — зелёный счётчик */}
                          {(processing === true || hasClips) && (
                            <Tag
                              color={processing === true ? "orange" : "green"}
                              style={{
                                position: "absolute",
                                top: "8px",
                                right: "8px",
                                margin: 0,
                              }}
                            >
                              {processing === true
                                ? "В обработке"
                                : `${clips.length} инцидентов`}
                            </Tag>
                          )}
                        </div>
                      }
                    >
                      <Card.Meta
                        title={
                          <Text strong ellipsis style={{ fontSize: "14px" }}>
                            {video.name}
                          </Text>
                        }
                        description={
                          <Space
                            orientation="vertical"
                            size="small"
                            style={{ width: "100%" }}
                          >
                            <Space wrap>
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
                                  color={
                                    processing === true ? "orange" : "green"
                                  }
                                >
                                  {processing === true
                                    ? "Обработка"
                                    : `${clips.length} инцидентов`}
                                </Tag>
                              )}
                            </Space>
                            <Text type="secondary" style={{ fontSize: "12px" }}>
                              {formatDate(video.modifiedAt)}
                            </Text>
                          </Space>
                        }
                      />

                      {/* Блок под мета-информацией */}

                      {/* Случай: загрузка или есть клипы (с любым статусом обработки) — показываем Collapse */}
                      {showCollapse && (
                        <div style={{ marginTop: "12px" }}>
                          <Collapse
                            size="small"
                            bordered={false}
                            style={{ background: "transparent" }}
                          >
                            <Panel
                              header={
                                <Space>
                                  {loadingClipsForVideo && <LoadingOutlined />}
                                  {processing === true &&
                                    hasClips &&
                                    !loadingClipsForVideo && (
                                      <LoadingOutlined />
                                    )}
                                  <Text type="secondary">
                                    {loadingClipsForVideo
                                      ? "Загрузка..."
                                      : processing === true && hasClips
                                        ? `Найдено инцидентов (${clips.length})`
                                        : `Найдено инцидентов (${clips.length})`}
                                  </Text>
                                </Space>
                              }
                              key="1"
                            >
                              <Spin spinning={loadingClipsForVideo}>
                                {(() => {
                                  if (loadingClipsForVideo) {
                                    return (
                                      <div
                                        style={{
                                          textAlign: "center",
                                          padding: "8px",
                                        }}
                                      >
                                        <Text type="secondary">
                                          Загрузка...
                                        </Text>
                                      </div>
                                    );
                                  }
                                  if (processing === true && hasClips) {
                                    // Показываем список и предупреждение, что обработка ещё идёт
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
                                                size={0}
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
                                                        fontSize: "14px",
                                                      }}
                                                    />
                                                    <Text>
                                                      Клип {clip.index}
                                                    </Text>
                                                  </Space>
                                                  <Tag color="blue">
                                                    {clip.sizeFormatted}
                                                  </Tag>
                                                </Space>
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
                                            <LoadingOutlined /> Идёт обработка,
                                            новые инциденты могут появиться
                                            позже.
                                          </Text>
                                        </div>
                                      </>
                                    );
                                  }
                                  if (processing === false && hasClips) {
                                    // Только список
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
                                              borderBottom: "1px solid #f0f0f0",
                                            }}
                                            onClick={() =>
                                              handleClipClick(clip, video)
                                            }
                                          >
                                            <Space
                                              orientation="vertical"
                                              size={0}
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
                                                      fontSize: "14px",
                                                    }}
                                                  />
                                                  <Text>Клип {clip.index}</Text>
                                                </Space>
                                                <Tag color="blue">
                                                  {clip.sizeFormatted}
                                                </Tag>
                                              </Space>
                                            </Space>
                                          </List.Item>
                                        )}
                                      />
                                    );
                                  }
                                  return null;
                                })()}
                              </Spin>
                            </Panel>
                          </Collapse>
                        </div>
                      )}

                      {/* Случай: обработка без клипов — просто сообщение без Collapse */}
                      {showProcessingWithoutClips && (
                        <div
                          style={{
                            marginTop: "12px",
                            textAlign: "center",
                            padding: "8px",
                            background: "#fafafa",
                            borderRadius: "4px",
                          }}
                        >
                          <Space>
                            <LoadingOutlined />
                            <Text type="secondary">Обработка...</Text>
                          </Space>
                        </div>
                      )}

                      {/* Отдельное сообщение, когда инцидентов нет */}
                      {showNoIncidents && (
                        <div
                          style={{
                            marginTop: "12px",
                            textAlign: "center",
                            padding: "8px",
                            background: "#fafafa",
                            borderRadius: "4px",
                          }}
                        >
                          <Text type="secondary">Инцидентов не найдено</Text>
                        </div>
                      )}
                    </Card>
                  </Col>
                );
              })}
            </Row>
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
                  Скачать
                </Button>
              </div>

              {/* Сообщение об обработке для видео */}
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
