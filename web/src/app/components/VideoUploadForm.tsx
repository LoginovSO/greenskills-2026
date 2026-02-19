"use client";

import React, { useState, useCallback, useRef, useEffect } from "react";
import { Form, Upload, Button, Card, App, Input } from "antd";
import {
  InboxOutlined,
  VideoCameraOutlined,
  ClearOutlined,
  CheckCircleOutlined,
} from "@ant-design/icons";
import type { UploadFile, UploadProps } from "antd/es/upload/interface";
import { VideoService } from "../../api/VideoService";

const { Dragger } = Upload;

// Интерфейс пропсов для внутреннего компонента
interface VideoUploadFormContentProps {
  fileList: UploadFile[];
  setFileList: React.Dispatch<React.SetStateAction<UploadFile[]>>;
  uploading: boolean;
  setUploading: React.Dispatch<React.SetStateAction<boolean>>;
  formKey: number;
  setFormKey: React.Dispatch<React.SetStateAction<number>>;
  userSearch: string;
  setUserSearch: React.Dispatch<React.SetStateAction<string>>;
  limitMb: number;
}

// Внутренний компонент, который имеет доступ к контексту App
const VideoUploadFormContent: React.FC<VideoUploadFormContentProps> = ({
  fileList,
  setFileList,
  uploading,
  setUploading,
  formKey,
  setFormKey,
  userSearch,
  setUserSearch,
  limitMb,
}) => {
  const { message } = App.useApp();
  const isMounted = useRef(true);

  useEffect(() => {
    return () => {
      isMounted.current = false;
    };
  }, []);

  const clearForm = useCallback(() => {
    setFileList([]);
    setUserSearch("");
    setFormKey(Date.now());
    message.success("Форма очищена");
  }, [message, setFileList, setUserSearch, setFormKey]);

  const handleUpload = async () => {
    const uploadFile = fileList[0]?.originFileObj;

    if (!uploadFile) {
      message.warning("Пожалуйста, выберите видео для загрузки");
      return;
    }

    setUploading(true);

    try {
      const response = await VideoService.uploadVideo(
        uploadFile as File,
        userSearch,
      );

      console.log("Ответ от сервера:", response);

      if (isMounted.current && response?.data) {
        message.success("Видео успешно загружено!");
        clearForm();
      } else {
        message.error(response?.message || "Ошибка при загрузке видео");
      }
    } catch (error: any) {
      console.error("Upload error:", error);
      message.error(error?.message || "Ошибка при загрузке видео");
    } finally {
      if (isMounted.current) {
        setUploading(false);
      }
    }
  };

  const uploadProps: UploadProps = {
    onRemove: () => {
      setFileList([]);
      setFormKey(Date.now());
      return true;
    },
    beforeUpload: (file) => {
      const isValidFormat =
        file.type === "video/mp4" || file.name.toLowerCase().endsWith(".mp4");
      if (!isValidFormat) {
        message.error("Можно загружать только MP4 файлы!");
        return Upload.LIST_IGNORE;
      }

      const isLessThanMB = file.size / 1024 / 1024 < limitMb;
      if (!isLessThanMB) {
        message.error(`Видео должно быть меньше ${limitMb} MB!`);
        return Upload.LIST_IGNORE;
      }

      const newFileList: UploadFile[] = [
        {
          uid: `upload-${Date.now()}`,
          name: file.name,
          status: "done",
          size: file.size,
          type: file.type,
          originFileObj: file,
        },
      ];

      setFileList(newFileList);
      return false;
    },
    fileList: fileList,
    maxCount: 1,
    accept: ".mp4,video/mp4",
    multiple: false,
    showUploadList: false,
    disabled: uploading,
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        padding: "24px",
        display: "flex",
        justifyContent: "center",
        alignItems: "flex-start",
      }}
    >
      <Card
        style={{
          maxWidth: "600px",
          width: "100%",
          boxShadow: "0 4px 12px rgba(0, 0, 0, 0.1)",
          borderRadius: "12px",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "24px",
          }}
        >
          <h1
            style={{
              margin: 0,
              display: "flex",
              alignItems: "center",
              gap: "8px",
              fontSize: "24px",
            }}
          >
            <VideoCameraOutlined style={{ color: "#1890ff" }} />
            Загрузка видео
          </h1>
          {fileList.length > 0 && (
            <Button
              icon={<ClearOutlined />}
              onClick={clearForm}
              disabled={uploading}
            >
              Очистить
            </Button>
          )}
        </div>

        <Form layout="vertical">
          <Form.Item
            label="Выберите видео файл"
            help={`Поддерживаются только MP4 файлы (макс. ${limitMb} MB)`}
          >
            <Dragger
              key={formKey}
              {...uploadProps}
              style={{
                background: fileList.length > 0 ? "#f6ffed" : undefined,
                borderColor: fileList.length > 0 ? "#b7eb8f" : undefined,
                transition: "all 0.3s",
              }}
            >
              {fileList.length > 0 ? (
                <div style={{ padding: "20px 0" }}>
                  <CheckCircleOutlined
                    style={{
                      fontSize: 48,
                      color: "#52c41a",
                      marginBottom: 16,
                    }}
                  />
                  <p className="ant-upload-text" style={{ color: "#52c41a" }}>
                    Файл выбран успешно!
                  </p>
                  <div
                    style={{
                      marginTop: 16,
                      padding: "12px",
                      background: "#fff",
                      borderRadius: "8px",
                      display: "inline-block",
                    }}
                  >
                    <p style={{ margin: 0, fontWeight: "bold" }}>
                      {fileList[0]!.name}
                    </p>
                    {fileList[0]!.size && (
                      <p
                        style={{
                          margin: "4px 0 0",
                          fontSize: 12,
                          color: "#666",
                        }}
                      >
                        {(fileList[0]!.size / 1024 / 1024).toFixed(2)} MB
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                <>
                  <p className="ant-upload-drag-icon">
                    <InboxOutlined style={{ color: "#1890ff" }} />
                  </p>
                  <p className="ant-upload-text">
                    Нажмите или перетащите видео для загрузки
                  </p>
                  <p className="ant-upload-hint">
                    Поддерживаются только MP4 файлы (макс. {limitMb}MB)
                  </p>
                </>
              )}
            </Dragger>
          </Form.Item>

          <Form.Item label="Поисковый запрос пользователя">
            <Input
              placeholder="Введите текст (необязательно)"
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              disabled={uploading}
              allowClear
            />
          </Form.Item>

          <Form.Item>
            <Button
              type="primary"
              onClick={handleUpload}
              disabled={!fileList.length || uploading}
              loading={uploading}
              block
              size="large"
              style={{ height: "48px", fontSize: "16px" }}
            >
              {uploading ? "Загрузка..." : "Загрузить видео"}
            </Button>
          </Form.Item>
        </Form>
      </Card>
    </div>
  );
};

// Основной компонент
const VideoUploadForm: React.FC = () => {
  const limitMb = 500;
  const [fileList, setFileList] = useState<UploadFile[]>([]);
  const [uploading, setUploading] = useState(false);
  const [formKey, setFormKey] = useState(Date.now());
  const [userSearch, setUserSearch] = useState("");

  return (
    <App>
      <VideoUploadFormContent
        fileList={fileList}
        setFileList={setFileList}
        uploading={uploading}
        setUploading={setUploading}
        formKey={formKey}
        setFormKey={setFormKey}
        userSearch={userSearch}
        setUserSearch={setUserSearch}
        limitMb={limitMb}
      />
    </App>
  );
};

export default VideoUploadForm;
