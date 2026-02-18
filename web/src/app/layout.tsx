import type { Metadata } from "next";
import { AntdRegistry } from "@ant-design/nextjs-registry";
import { ConfigProvider, App } from "antd";
import theme from "../config/configThema";
import ruRU from "antd/locale/ru_RU";
import { ReactNode } from "react";

import "./globals.css";

export const metadata: Metadata = {
  title: {
    template: "%s | Service",
    default: "Service",
  },
  description: "Сервис",
  keywords: ["Сервис", "сервис"],
  authors: [{ name: "Service" }],
  openGraph: {
    type: "website",
    locale: "ru_RU",
    siteName: "Service",
  },
  twitter: {
    card: "summary_large_image",
  },
  robots: {
    index: true,
    follow: true,
  },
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
