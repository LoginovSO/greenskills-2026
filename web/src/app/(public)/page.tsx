import { Card, Space, Row, Col, Button, Typography } from "antd";
import {
  SafetyCertificateOutlined,
  VideoCameraOutlined,
  ThunderboltOutlined,
  BulbOutlined,
  RobotOutlined,
  FileDoneOutlined,
} from "@ant-design/icons";
import Link from "next/link";

import Title from "antd/es/typography/Title";
import Text from "antd/es/typography/Text";
import Paragraph from "antd/es/typography/Paragraph";
import RunningCat from "@/app/components/cat/RunningCat";

export default function HomePage() {
  return (
    <div style={{ maxWidth: 1200, margin: "0 auto", padding: "48px 24px" }}>
      {/* Hero секция */}
      <Space
        orientation="vertical"
        size="large"
        style={{ width: "100%", textAlign: "center", marginBottom: 64 }}
      >
        <Title level={1}>Видеоаналитика для безопасности</Title>
        <Title level={3} type="secondary" style={{ fontWeight: 400 }}>
          Автоматическое распознавание инцидентов на видео
        </Title>
        <Paragraph style={{ fontSize: 18, maxWidth: 800, margin: "24px auto" }}>
          Наш сервис помогает автоматически обнаруживать и классифицировать
          различные инциденты в видеопотоке: от ДТП до противоправных действий.
          Просто загрузите видео и получите детальный анализ.
        </Paragraph>
        <Space size="middle">
          <Link href="/video-view" passHref>
            <Button type="primary" size="large" icon={<VideoCameraOutlined />}>
              Загрузить видео
            </Button>
          </Link>
          <Link href="/about" passHref>
            <Button size="large">Узнать больше</Button>
          </Link>
        </Space>
      </Space>

      {/* Возможности сервиса */}
      <Title level={2} style={{ textAlign: "center", marginBottom: 48 }}>
        Что мы умеем
      </Title>

      <Row gutter={[24, 24]}>
        <Col xs={24} sm={12} md={8}>
          <Card
            hoverable
            style={{ height: "100%" }}
            cover={
              <div
                style={{
                  fontSize: 48,
                  padding: "24px 0 0",
                  textAlign: "center",
                }}
              >
                <SafetyCertificateOutlined style={{ color: "#1890ff" }} />
              </div>
            }
          >
            <Typography>
              <Title level={5}>Обнаружение инцидентов</Title>
              <Text type="secondary">
                Автоматическое выявление ДТП, драк, падений и других нештатных
                ситуаций в реальном времени
              </Text>
            </Typography>
          </Card>
        </Col>

        <Col xs={24} sm={12} md={8}>
          <Card
            hoverable
            style={{ height: "100%" }}
            cover={
              <div
                style={{
                  fontSize: 48,
                  padding: "24px 0 0",
                  textAlign: "center",
                }}
              >
                <ThunderboltOutlined style={{ color: "#faad14" }} />
              </div>
            }
          >
            <Typography>
              <Title level={5}>Мгновенные уведомления</Title>
              <Text type="secondary">
                Моментальное оповещение ответственных лиц при обнаружении
                критических ситуаций
              </Text>
            </Typography>
          </Card>
        </Col>

        <Col xs={24} sm={12} md={8}>
          <Card
            hoverable
            style={{ height: "100%" }}
            cover={
              <div
                style={{
                  fontSize: 48,
                  padding: "24px 0 0",
                  textAlign: "center",
                }}
              >
                <RobotOutlined style={{ color: "#52c41a" }} />
              </div>
            }
          >
            <Typography>
              <Title level={5}>Точное распознавание</Title>
              <Text type="secondary">
                Нейросети с высокой точностью определяют тип инцидента и его
                участников
              </Text>
            </Typography>
          </Card>
        </Col>

        <Col xs={24} sm={12} md={8}>
          <Card
            hoverable
            style={{ height: "100%" }}
            cover={
              <div
                style={{
                  fontSize: 48,
                  padding: "24px 0 0",
                  textAlign: "center",
                }}
              >
                <FileDoneOutlined style={{ color: "#722ed1" }} />
              </div>
            }
          >
            <Typography>
              <Title level={5}>Детальная статистика</Title>
              <Text type="secondary">
                Подробные отчеты и аналитика по всем обнаруженным инцидентам
              </Text>
            </Typography>
          </Card>
        </Col>

        <Col xs={24} sm={12} md={8}>
          <Card
            hoverable
            style={{ height: "100%" }}
            cover={
              <div
                style={{
                  fontSize: 48,
                  padding: "24px 0 0",
                  textAlign: "center",
                }}
              >
                <VideoCameraOutlined style={{ color: "#eb2f96" }} />
              </div>
            }
          >
            <Typography>
              <Title level={5}>Поддержка форматов</Title>
              <Text type="secondary">
                Работа с любыми видеоформатами: MP4, AVI, MOV, MKV и другими
              </Text>
            </Typography>
          </Card>
        </Col>

        <Col xs={24} sm={12} md={8}>
          <Card
            hoverable
            style={{ height: "100%" }}
            cover={
              <div
                style={{
                  fontSize: 48,
                  padding: "24px 0 0",
                  textAlign: "center",
                }}
              >
                <BulbOutlined style={{ color: "#fa8c16" }} />
              </div>
            }
          >
            <Typography>
              <Title level={5}>Рекомендации по безопасности</Title>
              <Text type="secondary">
                Автоматическая генерация рекомендаций для предотвращения
                подобных инцидентов
              </Text>
            </Typography>
          </Card>
        </Col>
      </Row>

      {/* Секция как это работает */}
      <div style={{ marginTop: 80 }}>
        <Title level={2} style={{ textAlign: "center", marginBottom: 48 }}>
          Как это работает
        </Title>
        <Row gutter={[48, 24]} justify="center">
          <Col xs={24} md={8} style={{ textAlign: "center" }}>
            <div style={{ fontSize: 36, marginBottom: 16 }}>1️⃣</div>
            <Title level={4}>Загрузите видео</Title>
            <Text type="secondary">Загрузите видеофайл</Text>
          </Col>
          <Col xs={24} md={8} style={{ textAlign: "center" }}>
            <div style={{ fontSize: 36, marginBottom: 16 }}>2️⃣</div>
            <Title level={4}>Анализ нейросетью</Title>
            <Text type="secondary">
              Наша AI-модель анализирует видео и обнаруживает инциденты
            </Text>
          </Col>
          <Col xs={24} md={8} style={{ textAlign: "center" }}>
            <div style={{ fontSize: 36, marginBottom: 16 }}>3️⃣</div>
            <Title level={4}>Получите отчет</Title>
            <Text type="secondary">
              Детальный отчет с таймкодами и типами инцидентов
            </Text>
          </Col>
        </Row>
      </div>

      {/* Призыв к действию */}
      <div
        style={{
          marginTop: 80,
          padding: 48,
          background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
          borderRadius: 16,
          textAlign: "center",
          color: "white",
        }}
      >
        <Title level={2} style={{ color: "white", marginBottom: 16 }}>
          Готовы повысить безопасность?
        </Title>
        <Paragraph
          style={{
            color: "white",
            fontSize: 18,
            marginBottom: 32,
            opacity: 0.9,
          }}
        >
          Начните анализировать видео уже сегодня
        </Paragraph>
        <Link href="/video-view" passHref>
          <Button
            type="primary"
            size="large"
            ghost
            style={{ borderColor: "white", color: "white" }}
          >
            Загрузить первое видео
          </Button>
        </Link>
      </div>

      <RunningCat />
    </div>
  );
}
