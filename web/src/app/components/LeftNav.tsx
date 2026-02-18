import {
  HomeOutlined,
  VideoCameraOutlined,
  UploadOutlined,
} from "@ant-design/icons";
import Link from "next/link";
import { Space } from "antd";
import Text from "antd/es/typography/Text";

/** Интерфейс для навигационных ссылок */
interface INavLink {
  id: number;
  href: string;
  label: string;
  icon: React.ReactNode;
}

export default function LeftNav() {
  const leftNavLinks: INavLink[] = [
    {
      id: 1,
      href: "/",
      label: "Главная",
      icon: <HomeOutlined />,
    },
    {
      id: 2,
      href: "/video-view",
      label: "Список видео",
      icon: <VideoCameraOutlined />,
    },
    {
      id: 3,
      href: "/video-upload",
      label: "Загрузка видео",
      icon: <UploadOutlined />,
    },
  ];

  return (
    <Space size="large">
      {leftNavLinks.map((link) => (
        <Link key={link.id} href={link.href} passHref>
          <Space>
            {link.icon}
            <Text>{link.label}</Text>
          </Space>
        </Link>
      ))}
    </Space>
  );
}
