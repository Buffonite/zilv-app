"use client";

// 好友排行榜页面
// 添加好友、查看排行榜、删除好友

import { useState, useEffect, useCallback } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import toast from "react-hot-toast";
import Navbar from "@/components/Navbar";

interface FriendEntry {
  id: string;
  name: string | null;
  email: string;
  avatar: string | null;
  currentStreak: number;
  totalCheckins: number;
  isCurrentUser: boolean;
}

export default function FriendsPage() {
  const { status } = useSession();
  const router = useRouter();

  const [friends, setFriends] = useState<FriendEntry[]>([]);
  const [totalFriends, setTotalFriends] = useState(0);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [adding, setAdding] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // 获取好友列表
  const fetchFriends = useCallback(async () => {
    try {
      const res = await fetch("/api/friends");
      const data = await res.json();
      if (data.success) {
        setFriends(data.data.friends);
        setTotalFriends(data.data.totalFriends);
      }
    } catch {
      toast.error("加载好友列表失败");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (status === "authenticated") {
      fetchFriends();
    }
  }, [status, fetchFriends]);

  // 添加好友
  const handleAddFriend = async () => {
    if (!email.trim()) {
      toast.error("请输入好友的邮箱");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      toast.error("邮箱格式不正确");
      return;
    }

    setAdding(true);
    try {
      const res = await fetch("/api/friends", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json();

      if (data.success) {
        toast.success(`成功添加好友 ${data.data.friend.name || data.data.friend.email}！`);
        setEmail("");
        await fetchFriends();
      } else {
        toast.error(data.error || "添加失败");
      }
    } catch {
      toast.error("网络错误，请重试");
    } finally {
      setAdding(false);
    }
  };

  // 删除好友
  const handleDeleteFriend = async (friendId: string, friendName: string) => {
    if (!confirm(`确定要删除好友「${friendName}」吗？`)) return;

    setDeletingId(friendId);
    // 乐观更新：立即从列表移除
    const previousFriends = [...friends];
    setFriends((prev) => prev.filter((f) => f.id !== friendId));

    try {
      const res = await fetch(`/api/friends/${friendId}`, {
        method: "DELETE",
      });
      const data = await res.json();

      if (data.success) {
        toast.success("好友已删除");
        setTotalFriends((prev) => prev - 1);
      } else {
        // 回滚
        setFriends(previousFriends);
        toast.error(data.error || "删除失败");
      }
    } catch {
      setFriends(previousFriends);
      toast.error("网络错误，请重试");
    } finally {
      setDeletingId(null);
    }
  };

  // 获取排名图标
  const getRankDisplay = (rank: number) => {
    switch (rank) {
      case 1:
        return <span className="text-2xl">🥇</span>;
      case 2:
        return <span className="text-2xl">🥈</span>;
      case 3:
        return <span className="text-2xl">🥉</span>;
      default:
        return (
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#4A4234] text-sm font-bold text-[#8A7D6B]">
            {rank}
          </span>
        );
    }
  };

  // 获取排名边框颜色
  const getRankBorderClass = (rank: number, isCurrentUser: boolean) => {
    if (isCurrentUser) {
      return "border-[rgba(212,175,55,0.6)] shadow-[0_0_20px_rgba(212,175,55,0.15)]";
    }
    switch (rank) {
      case 1:
        return "border-[rgba(255,215,0,0.4)]";
      case 2:
        return "border-[rgba(192,192,192,0.4)]";
      case 3:
        return "border-[rgba(205,127,50,0.4)]";
      default:
        return "border-[rgba(212,175,55,0.15)]";
    }
  };

  if (status === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#2A2318]">
        <div className="gold-spinner" />
      </div>
    );
  }

  if (status === "unauthenticated") {
    router.push("/auth/signin");
    return null;
  }

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-[#2A2318] pb-12 pt-24 px-4">
        <div className="mx-auto max-w-lg">
          {/* 页面标题 */}
          <h1 className="gradient-text mb-8 text-center text-3xl font-black">
            好友 👥
          </h1>

          {/* ===== 添加好友区域 ===== */}
          <div className="card-shine mb-8 rounded-2xl border border-[rgba(212,175,55,0.15)] bg-[#3D3426]/80 p-5 backdrop-blur-sm">
            <h2 className="mb-4 text-base font-bold text-[#F5E6C8]">
              ➕ 添加好友
            </h2>
            <div className="flex gap-2">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAddFriend()}
                placeholder="输入好友的邮箱地址"
                className="gold-input flex-1"
                disabled={adding}
              />
              <button
                onClick={handleAddFriend}
                disabled={adding || !email.trim()}
                className="glow-button whitespace-nowrap rounded-xl px-5 py-2.5 text-sm font-bold disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {adding ? (
                  <div className="gold-spinner-sm border-[#1a1510]/30 border-t-[#1a1510]" />
                ) : (
                  "添加好友"
                )}
              </button>
            </div>
            <p className="mt-2 text-xs text-[#8A7D6B]">
              输入对方注册时使用的邮箱地址
            </p>
          </div>

          {/* ===== 好友排行榜 ===== */}
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-bold text-[#F5E6C8]">
              好友排行榜 🏆
            </h2>
            <span className="text-sm text-[#8A7D6B]">
              共 {totalFriends} 位好友
            </span>
          </div>

          {loading ? (
            <div className="flex flex-col items-center gap-4 py-12">
              <div className="gold-spinner" />
              <p className="text-sm text-[#8A7D6B]">加载中...</p>
            </div>
          ) : friends.length === 0 ? (
            /* 空状态 */
            <div className="card-shine rounded-2xl border border-[rgba(212,175,55,0.15)] bg-[#3D3426]/60 p-8 text-center backdrop-blur-sm">
              <div className="mb-4 text-5xl">👥</div>
              <p className="mb-2 text-lg font-bold text-[#F5E6C8]">
                还没有好友
              </p>
              <p className="text-sm text-[#8A7D6B]">
                快邀请朋友一起自律吧！
              </p>
            </div>
          ) : (
            /* 排行榜列表 */
            <div className="space-y-3">
              {friends.map((friend, index) => {
                const rank = index + 1;
                return (
                  <div
                    key={friend.id}
                    className={`
                      group relative rounded-2xl border bg-gradient-to-r p-4
                      transition-all duration-300 hover:scale-[1.02]
                      ${getRankBorderClass(rank, friend.isCurrentUser)}
                      ${friend.isCurrentUser
                        ? "from-[#3D3426] to-[#4A4234]/80"
                        : rank === 1
                          ? "from-[#3D3426] to-[#4A4234]/60"
                          : "from-[#3D3426]/80 to-[#3D3426]/60"
                      }
                    `}
                  >
                    <div className="flex items-center gap-3">
                      {/* 排名 */}
                      <div className="flex w-10 flex-shrink-0 items-center justify-center">
                        {getRankDisplay(rank)}
                      </div>

                      {/* 头像 */}
                      <div className="h-11 w-11 flex-shrink-0 overflow-hidden rounded-full border border-[rgba(212,175,55,0.2)] bg-[#4A4234]">
                        {friend.avatar ? (
                          <Image
                            src={friend.avatar}
                            alt={friend.name || "头像"}
                            width={44}
                            height={44}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-base font-bold text-[#D4AF37]">
                            {(friend.name || friend.email || "?")[0].toUpperCase()}
                          </div>
                        )}
                      </div>

                      {/* 信息 */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="truncate font-bold text-[#F5E6C8]">
                            {friend.name || friend.email.split("@")[0]}
                          </span>
                          {friend.isCurrentUser && (
                            <span className="rounded-full bg-[rgba(212,175,55,0.2)] px-2 py-0.5 text-xs font-bold text-[#D4AF37]">
                              你
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 flex items-center gap-3 text-xs text-[#8A7D6B]">
                          <span>📅 {friend.totalCheckins} 次签到</span>
                        </div>
                      </div>

                      {/* 连续天数 */}
                      <div className="flex flex-col items-end">
                        <span className="gradient-text text-2xl font-black leading-none">
                          {friend.currentStreak}
                        </span>
                        <span className="mt-0.5 text-xs text-[#8A7D6B]">
                          🔥 连续天
                        </span>
                      </div>

                      {/* 删除按钮（非当前用户） */}
                      {!friend.isCurrentUser && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteFriend(
                              friend.id,
                              friend.name || friend.email
                            );
                          }}
                          disabled={deletingId === friend.id}
                          className="absolute right-2 top-2 rounded-full p-1 text-[#8A7D6B] opacity-0 transition-all hover:bg-[rgba(220,107,107,0.1)] hover:text-[#DC6B6B] group-hover:opacity-100"
                          title="删除好友"
                        >
                          <svg
                            className="h-4 w-4"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M6 18L18 6M6 6l12 12"
                            />
                          </svg>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* 底部版本信息 */}
          <p className="mt-10 text-center text-xs text-[#5C4F3D]">
            自律！v0.4.0 · Phase 4
          </p>
        </div>
      </main>
    </>
  );
}
