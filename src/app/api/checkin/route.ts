// 签到 API
// POST /api/checkin — 执行签到
// 时区统一使用 America/New_York（Toronto）

import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { formatInTimeZone } from "date-fns-tz";

const TIMEZONE = "America/New_York";

// 获取今天的日期（YYYY-MM-DD，America/New_York 时区）
function getTodayDate(): string {
  return formatInTimeZone(new Date(), TIMEZONE, "yyyy-MM-dd");
}

// 计算连续签到天数
async function calculateStreak(userId: string, todayDate: string): Promise<number> {
  // 获取最近 365 条签到记录，按日期降序
  const checkIns = await prisma.checkIn.findMany({
    where: { userId },
    orderBy: { date: "desc" },
    take: 365,
    select: { date: true },
  });

  if (checkIns.length === 0) return 0;

  // 构建日期集合
  const dateSet = new Set(checkIns.map((c) => c.date));

  let streak = 0;
  let currentDate = new Date(todayDate + "T12:00:00"); // 中午避免时区问题

  // 从今天开始倒推
  while (true) {
    const dateStr = currentDate.toISOString().slice(0, 10);
    if (dateSet.has(dateStr)) {
      streak++;
      // 往前推一天
      currentDate.setDate(currentDate.getDate() - 1);
    } else {
      break;
    }
  }

  return streak;
}

// POST /api/checkin — 签到
export async function POST() {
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

    // 检查今天是否已签到
    const existing = await prisma.checkIn.findUnique({
      where: {
        userId_date: {
          userId,
          date: todayDate,
        },
      },
    });

    if (existing) {
      return NextResponse.json(
        { success: false, error: "今天已经签到过了" },
        { status: 409 }
      );
    }

    // 创建签到记录
    await prisma.checkIn.create({
      data: {
        userId,
        date: todayDate,
      },
    });

    // 计算新的连续天数
    const currentStreak = await calculateStreak(userId, todayDate);

    // 获取总签到次数
    const totalCheckins = await prisma.checkIn.count({
      where: { userId },
    });

    return NextResponse.json({
      success: true,
      data: {
        date: todayDate,
        currentStreak,
        totalCheckins,
      },
    });
  } catch (error) {
    console.error("签到失败:", error);
    return NextResponse.json(
      { success: false, error: "签到失败，请重试" },
      { status: 500 }
    );
  }
}
