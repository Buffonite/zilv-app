"use client";

// 金色主题 Toast 配置
import { Toaster } from "react-hot-toast";

export default function ToastProvider() {
  return (
    <Toaster
      position="top-center"
      toastOptions={{
        duration: 3000,
        style: {
          background: "#3D3426",
          color: "#F5E6C8",
          border: "1px solid rgba(212, 175, 55, 0.3)",
          borderRadius: "12px",
          fontSize: "14px",
          fontFamily: '"Noto Sans SC", sans-serif',
        },
        success: {
          iconTheme: {
            primary: "#D4AF37",
            secondary: "#2A2318",
          },
        },
        error: {
          iconTheme: {
            primary: "#DC2626",
            secondary: "#2A2318",
          },
          style: {
            border: "1px solid rgba(220, 38, 38, 0.3)",
          },
        },
      }}
    />
  );
}
