import type { Metadata } from "next";
import SessionProvider from "@/components/SessionProvider";
import ToastProvider from "@/components/Toast";
import "./globals.css";

// 网站元数据
export const metadata: Metadata = {
  title: "自律！- 每日习惯签到",
  description:
    "自律！是一个帮助你养成习惯的每日签到应用。记录你的每一天，见证自律的力量。",
  keywords: ["自律", "习惯", "签到", "打卡", "每日记录", "习惯养成"],
  authors: [{ name: "自律！团队" }],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
      </head>
      <body className="min-h-screen bg-[#2A2318] text-[#F5E6C8] antialiased">
        <SessionProvider>
          {children}
          <ToastProvider />
        </SessionProvider>
      </body>
    </html>
  );
}
