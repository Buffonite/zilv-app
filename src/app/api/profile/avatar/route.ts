// 头像上传 API
// 支持 jpg, png, webp，最大 2MB
// 保存到 public/avatars/

import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { writeFile, mkdir } from "fs/promises";
import path from "path";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_SIZE = 2 * 1024 * 1024; // 2MB
const AVATARS_DIR = path.join(process.cwd(), "public", "avatars");

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, error: "未登录" },
        { status: 401 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("avatar") as File | null;

    if (!file) {
      return NextResponse.json(
        { success: false, error: "请选择头像文件" },
        { status: 400 }
      );
    }

    // 验证文件类型
    if (!ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json(
        { success: false, error: "只支持 JPG、PNG、WebP 格式" },
        { status: 400 }
      );
    }

    // 验证文件大小
    if (file.size > MAX_SIZE) {
      return NextResponse.json(
        { success: false, error: "头像文件不能超过 2MB" },
        { status: 400 }
      );
    }

    // 确保目录存在
    await mkdir(AVATARS_DIR, { recursive: true });

    // 生成文件名
    const ext = file.type.split("/")[1] === "jpeg" ? "jpg" : file.type.split("/")[1];
    const filename = `${session.user.id}-${Date.now()}.${ext}`;
    const filepath = path.join(AVATARS_DIR, filename);

    // 写入文件
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    await writeFile(filepath, buffer);

    // 更新数据库
    const avatarUrl = `/avatars/${filename}`;
    await prisma.user.update({
      where: { id: session.user.id },
      data: { avatar: avatarUrl },
    });

    return NextResponse.json({
      success: true,
      data: { avatar: avatarUrl },
      message: "头像上传成功",
    });
  } catch (error) {
    console.error("头像上传失败:", error);
    return NextResponse.json(
      { success: false, error: "上传失败，请稍后重试" },
      { status: 500 }
    );
  }
}
