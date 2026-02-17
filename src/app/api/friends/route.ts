// 好友 API
// POST /api/friends — 添加好友（通过邮箱）
// GET  /api/friends — 获取好友列表（含排行榜数据）

import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { formatInTimeZone } from "date-fns-tz";

const TIMEZONE = "America/New_York";
const MAX_FRIENDS = 100;

function getTodayDate(): string {
  return formatInTimeZone(new Date(), TIMEZONE, "yyyy-MM-dd");
}

// 计算某用户的连续签到天数
async function calculateStreak(userId: string, todayDate: string): Promise<number> {
  const checkIns = await prisma.checkIn.findMany({
    where: { userId },
    orderBy: { date: "desc" },
    take: 365,
    select: { date: true },
  });

  if (checkIns.length === 0) return 0;

  const dateSet = new Set(checkIns.map((c) => c.date));

  let streak = 0;
  const currentDate = new Date(todayDate + "T12:00:00");

  const todayStr = currentDate.toISOString().slice(0, 10);
  if (!dateSet.has(todayStr)) {
    currentDate.setDate(currentDate.getDate() - 1);
    const yesterdayStr = currentDate.toISOString().slice(0, 10);
    if (!dateSet.has(yesterdayStr)) {
      return 0;
    }
  }

  while (true) {
    const dateStr = currentDate.toISOString().slice(0, 10);
    if (dateSet.has(dateStr)) {
      streak++;
      currentDate.setDate(currentDate.getDate() - 1);
    } else {
      break;
    }
  }

  return streak;
}

// POST — 添加好友
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, error: "请先登录" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { email } = body;

    // 验证邮箱格式
    if (!email || typeof email !== "string") {
      return NextResponse.json(
        { success: false, error: "请输入邮箱地址" },
        { status: 400 }
      );
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      return NextResponse.json(
        { success: false, error: "邮箱格式不正确" },
        { status: 400 }
      );
    }

    const userId = session.user.id;
    const trimmedEmail = email.trim().toLowerCase();

    // 查找目标用户
    const targetUser = await prisma.user.findUnique({
      where: { email: trimmedEmail },
      select: { id: true, name: true, email: true, avatar: true },
    });

    if (!targetUser) {
      return NextResponse.json(
        { success: false, error: "用户不存在" },
        { status: 404 }
      );
    }

    // 不能添加自己
    if (targetUser.id === userId) {
      return NextResponse.json(
        { success: false, error: "不能添加自己为好友" },
        { status: 400 }
      );
    }

    // 检查好友上限
    const friendCount = await prisma.friend.count({
      where: { userId },
    });

    if (friendCount >= MAX_FRIENDS) {
      return NextResponse.json(
        { success: false, error: `好友数量已达上限（${MAX_FRIENDS}人）` },
        { status: 400 }
      );
    }

    // 检查是否已经是好友
    const existingFriend = await prisma.friend.findUnique({
      where: {
        userId_friendId: { userId, friendId: targetUser.id },
      },
    });

    if (existingFriend) {
      return NextResponse.json(
        { success: false, error: "已经是好友了" },
        { status: 409 }
      );
    }

    // 创建双向好友关系
    await prisma.$transaction([
      prisma.friend.create({
        data: { userId, friendId: targetUser.id },
      }),
      prisma.friend.create({
        data: { userId: targetUser.id, friendId: userId },
      }),
    ]);

    return NextResponse.json({
      success: true,
      data: {
        friend: {
          id: targetUser.id,
          name: targetUser.name,
          email: targetUser.email,
          avatar: targetUser.avatar,
        },
      },
      message: "好友添加成功！",
    });
  } catch (error) {
    console.error("添加好友失败:", error);
    return NextResponse.json(
      { success: false, error: "添加好友失败" },
      { status: 500 }
    );
  }
}

// GET — 获取好友列表（排行榜）
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, error: "请先登录" },
        { status: 401 }
      );
    }

    const userId = session.user.id;
    const todayDate = getTodayDate();

    // 获取好友关系列表（包含好友的基本信息）
    const friendRelations = await prisma.friend.findMany({
      where: { userId },
      include: {
        friend: {
          select: { id: true, name: true, email: true, avatar: true },
        },
      },
    });

    // 收集所有需要查询统计的用户 ID（包括当前用户）
    const allUserIds = [userId, ...friendRelations.map((f) => f.friend.id)];

    // 批量查询所有用户的总签到次数（避免 N+1）
    const totalCheckinCounts = await prisma.checkIn.groupBy({
      by: ["userId"],
      where: { userId: { in: allUserIds } },
      _count: { id: true },
    });

    const checkinCountMap = new Map(
      totalCheckinCounts.map((c) => [c.userId, c._count.id])
    );

    // 并行计算所有用户的连续签到天数
    const streakPromises = allUserIds.map(async (uid) => {
      const streak = await calculateStreak(uid, todayDate);
      return { userId: uid, streak };
    });
    const streakResults = await Promise.all(streakPromises);
    const streakMap = new Map(
      streakResults.map((s) => [s.userId, s.streak])
    );

    // 获取当前用户信息
    const currentUser = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, email: true, avatar: true },
    });

    // 构建排行榜数据
    interface LeaderboardEntry {
      id: string;
      name: string | null;
      email: string;
      avatar: string | null;
      currentStreak: number;
      totalCheckins: number;
      isCurrentUser: boolean;
    }

    const leaderboard: LeaderboardEntry[] = [];

    // 添加当前用户
    if (currentUser) {
      leaderboard.push({
        id: currentUser.id,
        name: currentUser.name,
        email: currentUser.email,
        avatar: currentUser.avatar,
        currentStreak: streakMap.get(userId) || 0,
        totalCheckins: checkinCountMap.get(userId) || 0,
        isCurrentUser: true,
      });
    }

    // 添加好友
    for (const rel of friendRelations) {
      leaderboard.push({
        id: rel.friend.id,
        name: rel.friend.name,
        email: rel.friend.email,
        avatar: rel.friend.avatar,
        currentStreak: streakMap.get(rel.friend.id) || 0,
        totalCheckins: checkinCountMap.get(rel.friend.id) || 0,
        isCurrentUser: false,
      });
    }

    // 按连续签到天数降序排序，相同则按总签到次数降序
    leaderboard.sort((a, b) => {
      if (b.currentStreak !== a.currentStreak) {
        return b.currentStreak - a.currentStreak;
      }
      return b.totalCheckins - a.totalCheckins;
    });

    return NextResponse.json({
      success: true,
      data: {
        friends: leaderboard,
        totalFriends: friendRelations.length,
      },
    });
  } catch (error) {
    console.error("获取好友列表失败:", error);
    return NextResponse.json(
      { success: false, error: "获取好友列表失败" },
      { status: 500 }
    );
  }
}
