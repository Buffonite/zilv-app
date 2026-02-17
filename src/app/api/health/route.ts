// 健康检查 API
// 用于验证服务器是否正常运行

import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    app: "自律！",
    version: "0.1.0",
    phase: 1,
    timestamp: new Date().toISOString(),
  });
}
