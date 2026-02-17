// 删除好友 API
// DELETE /api/friends/:friendId — 删除双向好友关系

import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ friendId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, error: "请先登录" },
        { status: 401 }
      );
    }

    const { friendId } = await params;
    const userId = session.user.id;

    if (!friendId) {
      return NextResponse.json(
        { success: false, error: "缺少好友 ID" },
        { status: 400 }
      );
    }

    // 删除双向好友关系
    await prisma.$transaction([
      prisma.friend.deleteMany({
        where: { userId, friendId },
      }),
      prisma.friend.deleteMany({
        where: { userId: friendId, friendId: userId },
      }),
    ]);

    return NextResponse.json({
      success: true,
      message: "好友已删除",
    });
  } catch (error) {
    console.error("删除好友失败:", error);
    return NextResponse.json(
      { success: false, error: "删除好友失败" },
      { status: 500 }
    );
  }
}
