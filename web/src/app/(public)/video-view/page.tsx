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
} from "antd";
import {
  PlayCircleOutlined,
  FileOutlined,
  ReloadOutlined,
  DownloadOutlined,
  ScissorOutlined,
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
  data?: T;
  error?: string;
  count?: number;
  timestamp: string;
}

const API_BASE_URL = "http://localhost:3001/video-viewer";

export default function VideosPage() {
  const [videos, setVideos] = useState<VideoFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [clipsMap, setClipsMap] = useState<Record<string, ClipFile[]>>({});
  const [loadingClips, setLoadingClips] = useState<Record<string, boolean>>({});

  const [selectedVideo, setSelectedVideo] = useState<VideoFile | null>(null);
  const [selectedClip, setSelectedClip] = useState<ClipFile | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [modalType, setModalType] = useState<"video" | "clip">("video");
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    fetchVideos();
  }, []);

  const fetchVideos = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/list`);
      const data: ApiResponse<VideoFile[]> = await response.json();

      if (data.success) {
        setVideos(data.data || []);
        // После загрузки видео, загружаем клипы для каждого
        if (data.data) {
          data.data.forEach((video) => fetchClips(video.name));
        }
      } else {
        message.error(data.error || "Ошибка при загрузке видео");
      }
    } catch (error) {
      message.error("Не удалось загрузить список видео");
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
              const loadingClipsForVideo = loadingClips[video.name] || false;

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
                        {hasClips && (
                          <Tag
                            color="green"
                            style={{
                              position: "absolute",
                              top: "8px",
                              right: "8px",
                              margin: 0,
                            }}
                          >
                            {clips.length} клипов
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
                            {hasClips && (
                              <Tag icon={<ScissorOutlined />} color="green">
                                {clips.length} клипов
                              </Tag>
                            )}
                          </Space>
                          <Text type="secondary" style={{ fontSize: "12px" }}>
                            {formatDate(video.modifiedAt)}
                          </Text>
                        </Space>
                      }
                    />

                    {/* Отображение клипов под видео */}
                    {hasClips && (
                      <div style={{ marginTop: "12px" }}>
                        <Collapse
                          size="small"
                          bordered={false}
                          style={{ background: "transparent" }}
                        >
                          <Panel
                            header={
                              <Space>
                                <ScissorOutlined />
                                <Text type="secondary">
                                  Клипы ({clips.length})
                                </Text>
                              </Space>
                            }
                            key="1"
                          >
                            <Spin spinning={loadingClipsForVideo}>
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
                                    onClick={() => handleClipClick(clip, video)}
                                  >
                                    <Space
                                      direction="vertical"
                                      size={0}
                                      style={{ width: "100%" }}
                                    >
                                      <Space
                                        align="center"
                                        style={{
                                          width: "100%",
                                          justifyContent: "space-between",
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
                            </Spin>
                          </Panel>
                        </Collapse>
                      </div>
                    )}
                  </Card>
                </Col>
              );
            })}
          </Row>
        )}
      </Spin>

      {/* Модальное окно для просмотра видео или клипа */}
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
        destroyOnClose={true}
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
                key={getVideoSource()} // Важно для перезагрузки при смене видео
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
          </div>
        )}
      </Modal>
    </div>
  );
}
