"use client";

// 欢迎页 - 自律！App 首页
// 已登录用户看到签到面板，未登录用户看到引导页

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import CheckInButton from "@/components/CheckInButton";

interface FriendPreview {
  id: string;
  name: string | null;
  email: string;
  avatar: string | null;
  currentStreak: number;
  isCurrentUser: boolean;
}

export default function HomePage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [topFriends, setTopFriends] = useState<FriendPreview[]>([]);
  const [hasFriends, setHasFriends] = useState(false);

  // 获取好友排行前 3 名
  useEffect(() => {
    if (status === "authenticated") {
      fetch("/api/friends")
        .then((res) => res.json())
        .then((data) => {
          if (data.success && data.data.totalFriends > 0) {
            setHasFriends(true);
            // 取前 3 名
            setTopFriends(data.data.friends.slice(0, 3));
          }
        })
        .catch(() => {/* 静默失败 */});
    }
  }, [status]);

  const handleStart = () => {
    router.push("/auth/signin");
  };

  return (
    <>
      <Navbar />
      <main className="relative min-h-screen overflow-hidden bg-[#2A2318]">
        {/* 背景装饰 - 金色光球 */}
        <div className="pointer-events-none absolute inset-0">
          <div className="animate-drift absolute -left-32 -top-32 h-96 w-96 rounded-full bg-[#D4AF37]/5 blur-3xl" />
          <div
            className="animate-drift absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-[#B8860B]/5 blur-3xl"
            style={{ animationDelay: "-10s" }}
          />
          <div
            className="animate-drift absolute left-1/2 top-1/3 h-64 w-64 -translate-x-1/2 rounded-full bg-[#C9A961]/3 blur-3xl"
            style={{ animationDelay: "-5s" }}
          />
        </div>

        {/* 主要内容区域 */}
        <div className="relative z-10 flex min-h-screen flex-col items-center justify-center px-4">
          {/* Loading 状态 */}
          {status === "loading" && (
            <div className="flex flex-col items-center gap-4">
              <div className="gold-spinner" />
              <p className="text-sm text-[#8A7D6B]">加载中...</p>
            </div>
          )}

          {/* 已登录 — 签到面板 */}
          {status === "authenticated" && session?.user && (
            <div className="flex flex-col items-center">
              {/* Logo */}
              <div className="mb-4">
                <Image
                  src="/logo.png"
                  alt="自律！"
                  width={80}
                  height={80}
                  className="rounded-2xl shadow-lg shadow-[#D4AF37]/20"
                  priority
                />
              </div>

              {/* 问候语 */}
              <h1 className="gradient-text mb-2 text-3xl font-black sm:text-4xl">
                自律！
              </h1>
              <p className="mb-10 text-sm text-[#B8A88A]">
                欢迎回来，{session.user.name || session.user.email?.split("@")[0]} 👋
              </p>

              {/* 签到按钮 + 统计 */}
              <CheckInButton />

              {/* 好友竞技区域 */}
              <div className="mt-10 w-full max-w-sm">
                <div className="card-shine rounded-2xl border border-[rgba(212,175,55,0.15)] bg-[#3D3426]/60 p-5 backdrop-blur-sm">
                  <h3 className="mb-4 text-center text-base font-bold text-[#F5E6C8]">
                    好友竞技 🏆
                  </h3>

                  {hasFriends && topFriends.length > 0 ? (
                    <>
                      <div className="space-y-2.5">
                        {topFriends.map((friend, i) => {
                          const medals = ["🥇", "🥈", "🥉"];
                          return (
                            <div
                              key={friend.id}
                              className={`flex items-center gap-3 rounded-xl p-2.5 transition-colors ${
                                friend.isCurrentUser
                                  ? "bg-[rgba(212,175,55,0.1)] border border-[rgba(212,175,55,0.2)]"
                                  : "hover:bg-[rgba(212,175,55,0.05)]"
                              }`}
                            >
                              <span className="text-lg">{medals[i]}</span>
                              <div className="h-8 w-8 flex-shrink-0 overflow-hidden rounded-full bg-[#4A4234]">
                                {friend.avatar ? (
                                  <Image
                                    src={friend.avatar}
                                    alt={friend.name || ""}
                                    width={32}
                                    height={32}
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  <div className="flex h-full w-full items-center justify-center text-xs font-bold text-[#D4AF37]">
                                    {(friend.name || friend.email || "?")[0].toUpperCase()}
                                  </div>
                                )}
                              </div>
                              <span className="flex-1 truncate text-sm text-[#F5E6C8]">
                                {friend.name || friend.email.split("@")[0]}
                                {friend.isCurrentUser && (
                                  <span className="ml-1 text-xs text-[#D4AF37]">（你）</span>
                                )}
                              </span>
                              <span className="gradient-text text-lg font-black">
                                {friend.currentStreak}
                              </span>
                              <span className="text-xs text-[#8A7D6B]">🔥</span>
                            </div>
                          );
                        })}
                      </div>
                      <Link
                        href="/friends"
                        className="mt-4 block text-center text-sm font-semibold text-[#D4AF37] transition-colors hover:text-[#FFD700]"
                      >
                        查看完整排行榜 →
                      </Link>
                    </>
                  ) : (
                    <div className="text-center">
                      <p className="mb-3 text-sm text-[#8A7D6B]">
                        邀请好友一起挑战
                      </p>
                      <Link
                        href="/friends"
                        className="inline-block rounded-full border border-[#D4AF37] px-4 py-2 text-sm font-semibold text-[#D4AF37] transition-all hover:bg-[rgba(212,175,55,0.1)]"
                      >
                        添加好友 →
                      </Link>
                    </div>
                  )}
                </div>
              </div>

              {/* 底部链接 */}
              <div className="mt-6 flex gap-6">
                <button
                  onClick={() => router.push("/profile")}
                  className="text-sm text-[#8A7D6B] transition-colors hover:text-[#D4AF37]"
                >
                  个人资料 →
                </button>
              </div>
            </div>
          )}

          {/* 未登录 — 引导页 */}
          {status === "unauthenticated" && (
            <>
              {/* Logo */}
              <div className="animate-float mb-8">
                <div className="relative">
                  <div className="animate-pulse-ring absolute inset-[-8px] rounded-2xl bg-[#D4AF37]/15" />
                  <Image
                    src="/logo.png"
                    alt="自律！"
                    width={120}
                    height={120}
                    className="relative rounded-2xl shadow-2xl shadow-[#D4AF37]/20"
                    priority
                  />
                </div>
              </div>

              {/* 主标题 */}
              <h1 className="gradient-text mb-4 text-center text-6xl font-black tracking-tight sm:text-7xl md:text-8xl">
                自律！
              </h1>

              <p className="mb-2 text-center text-lg font-medium text-[#B8A88A] sm:text-xl">
                每日习惯签到 · 见证自律的力量
              </p>

              <p className="mb-12 max-w-md text-center text-sm leading-relaxed text-[#8A7D6B]">
                记录你的每一天，追踪习惯养成进度。
                <br />
                像收集卡牌一样，收集你的自律徽章。
              </p>

              {/* 功能亮点卡片 */}
              <div className="mb-12 grid max-w-2xl grid-cols-1 gap-4 sm:grid-cols-3">
                <FeatureCard
                  emoji="📅"
                  title="每日签到"
                  description="一键打卡，记录你的坚持"
                />
                <FeatureCard
                  emoji="🏆"
                  title="成就徽章"
                  description="解锁专属成就，激励前行"
                />
                <FeatureCard
                  emoji="📊"
                  title="数据统计"
                  description="可视化你的自律之路"
                />
              </div>

              <button
                onClick={handleStart}
                className="glow-button rounded-full px-10 py-4 text-lg font-bold"
              >
                🚀 开始使用
              </button>
            </>
          )}

          {/* 底部版本信息 */}
          <footer className="absolute bottom-6 text-center text-xs text-[#5C4F3D]">
            <p>自律！v0.4.0 · Phase 4</p>
            <p className="mt-1 text-[#8A7D6B]">用自律点亮每一天 ✨</p>
          </footer>
        </div>
      </main>
    </>
  );
}

// 功能亮点卡片组件
function FeatureCard({
  emoji,
  title,
  description,
}: {
  emoji: string;
  title: string;
  description: string;
}) {
  return (
    <div className="card-shine rounded-2xl border border-[rgba(212,175,55,0.15)] bg-[#3D3426]/60 p-6 text-center backdrop-blur-sm transition-all hover:border-[rgba(212,175,55,0.3)] hover:bg-[#3D3426]/80">
      <div className="mb-3 text-3xl">{emoji}</div>
      <h3 className="mb-1 text-sm font-bold text-[#F5E6C8]">{title}</h3>
      <p className="text-xs text-[#8A7D6B]">{description}</p>
    </div>
  );
}
