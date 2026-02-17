// 签到统计 API
// GET /api/checkin/stats — 获取签到统计数据

import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { formatInTimeZone } from "date-fns-tz";

const TIMEZONE = "America/New_York";

function getTodayDate(): string {
  return formatInTimeZone(new Date(), TIMEZONE, "yyyy-MM-dd");
}

// 计算连续签到天数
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
  let currentDate = new Date(todayDate + "T12:00:00");

  // 如果今天没签到，从昨天开始检查
  const todayStr = currentDate.toISOString().slice(0, 10);
  if (!dateSet.has(todayStr)) {
    // 今天没签到 — 从昨天开始
    currentDate.setDate(currentDate.getDate() - 1);
    const yesterdayStr = currentDate.toISOString().slice(0, 10);
    if (!dateSet.has(yesterdayStr)) {
      // 昨天也没签到 → streak = 0
      return 0;
    }
  }

  // 从当前日期开始倒推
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

// 获取最近 7 天的签到记录
async function getRecentCheckins(userId: string, todayDate: string): Promise<Record<string, boolean>> {
  const result: Record<string, boolean> = {};
  const baseDate = new Date(todayDate + "T12:00:00");

  // 生成最近 7 天的日期
  const dates: string[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(baseDate);
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().slice(0, 10);
    dates.push(dateStr);
    result[dateStr] = false;
  }

  // 查询这 7 天内的签到记录
  const checkIns = await prisma.checkIn.findMany({
    where: {
      userId,
      date: { in: dates },
    },
    select: { date: true },
  });

  for (const c of checkIns) {
    result[c.date] = true;
  }

  return result;
}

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

    // 并行查询
    const [totalCheckins, lastCheckIn, currentStreak, recentDays] = await Promise.all([
      prisma.checkIn.count({ where: { userId } }),
      prisma.checkIn.findFirst({
        where: { userId },
        orderBy: { date: "desc" },
        select: { date: true },
      }),
      calculateStreak(userId, todayDate),
      getRecentCheckins(userId, todayDate),
    ]);

    const todayCheckedIn = lastCheckIn?.date === todayDate;

    return NextResponse.json({
      success: true,
      data: {
        currentStreak,
        totalCheckins,
        lastCheckin: lastCheckIn?.date || null,
        todayCheckedIn,
        recentDays, // 最近 7 天签到记录
      },
    });
  } catch (error) {
    console.error("获取签到统计失败:", error);
    return NextResponse.json(
      { success: false, error: "获取统计失败" },
      { status: 500 }
    );
  }
}
