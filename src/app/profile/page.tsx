"use client";

// 用户资料页面 + 签到统计卡片
import { useState, useRef, useEffect } from "react";
import { useSession, signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import toast from "react-hot-toast";
import Navbar from "@/components/Navbar";

interface CheckInStats {
  currentStreak: number;
  totalCheckins: number;
  lastCheckin: string | null;
  todayCheckedIn: boolean;
  recentDays: Record<string, boolean>;
}

export default function ProfilePage() {
  const { data: session, status, update } = useSession();
  const router = useRouter();

  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [provider, setProvider] = useState("");
  const [createdAt, setCreatedAt] = useState("");
  const [editingName, setEditingName] = useState(false);
  const [savingName, setSavingName] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [checkinStats, setCheckinStats] = useState<CheckInStats | null>(null);
  const [friendCount, setFriendCount] = useState<number>(0);
  const [myRank, setMyRank] = useState<number | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // 加载用户资料 + 签到统计 + 好友数据
  useEffect(() => {
    if (status === "authenticated") {
      fetchProfile();
      fetchCheckinStats();
      fetchFriendStats();
    }
  }, [status]);

  const fetchProfile = async () => {
    try {
      const res = await fetch("/api/profile");
      const data = await res.json();
      if (data.success && data.data) {
        setName(data.data.name || "");
        setAvatar(data.data.avatar);
        setEmail(data.data.email);
        setProvider(data.data.provider);
        setCreatedAt(
          new Date(data.data.createdAt).toLocaleDateString("zh-CN", {
            year: "numeric",
            month: "long",
            day: "numeric",
          })
        );
      }
    } catch {
      toast.error("加载资料失败");
    }
  };

  const fetchFriendStats = async () => {
    try {
      const res = await fetch("/api/friends");
      const data = await res.json();
      if (data.success) {
        setFriendCount(data.data.totalFriends);
        // 找到自己的排名
        const friends = data.data.friends as Array<{ isCurrentUser: boolean }>;
        const rankIndex = friends.findIndex((f) => f.isCurrentUser);
        if (rankIndex !== -1) {
          setMyRank(rankIndex + 1);
        }
      }
    } catch {
      // 静默失败
    }
  };

  const fetchCheckinStats = async () => {
    try {
      const res = await fetch("/api/checkin/stats");
      const data = await res.json();
      if (data.success) {
        setCheckinStats(data.data);
      }
    } catch {
      // 静默失败
    }
  };

  // 保存姓名
  const handleSaveName = async () => {
    if (!name.trim()) {
      toast.error("姓名不能为空");
      return;
    }
    setSavingName(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim() }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success("姓名已更新");
        setEditingName(false);
        await update({ name: name.trim() });
      } else {
        toast.error(data.error || "更新失败");
      }
    } catch {
      toast.error("网络错误");
    } finally {
      setSavingName(false);
    }
  };

  // 上传头像
  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      toast.error("只支持 JPG、PNG、WebP 格式");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error("头像文件不能超过 2MB");
      return;
    }

    setUploadingAvatar(true);
    try {
      const formData = new FormData();
      formData.append("avatar", file);

      const res = await fetch("/api/profile/avatar", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();

      if (data.success) {
        setAvatar(data.data.avatar);
        toast.success("头像已更新");
        await update({ image: data.data.avatar });
      } else {
        toast.error(data.error || "上传失败");
      }
    } catch {
      toast.error("上传失败");
    } finally {
      setUploadingAvatar(false);
    }
  };

  // 退出登录
  const handleSignOut = () => {
    signOut({ callbackUrl: "/" });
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
      <main className="min-h-screen bg-[#2A2318] pt-24 pb-12 px-4">
        <div className="mx-auto max-w-lg">
          <h1 className="gradient-text mb-8 text-center text-3xl font-black">
            个人资料
          </h1>

          {/* 头像区域 */}
          <div className="mb-8 flex flex-col items-center">
            <div className="relative group">
              <div className="h-28 w-28 overflow-hidden rounded-full border-2 border-[rgba(212,175,55,0.3)] bg-[#4A4234] shadow-xl shadow-[#D4AF37]/10">
                {avatar ? (
                  <Image
                    src={avatar}
                    alt="头像"
                    width={112}
                    height={112}
                    className="h-full w-full object-cover"
                  />
                ) : session?.user?.image ? (
                  <Image
                    src={session.user.image}
                    alt="头像"
                    width={112}
                    height={112}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-4xl font-black text-[#D4AF37]">
                    {(name || email || "?")[0].toUpperCase()}
                  </div>
                )}
              </div>

              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadingAvatar}
                className="absolute inset-0 flex items-center justify-center rounded-full bg-black/50 opacity-0 transition-opacity group-hover:opacity-100"
              >
                {uploadingAvatar ? (
                  <div className="gold-spinner-sm" />
                ) : (
                  <svg className="h-6 w-6 text-[#D4AF37]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                )}
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleAvatarUpload}
                className="hidden"
              />
            </div>
            <p className="mt-3 text-xs text-[#8A7D6B]">
              点击头像更换（支持 JPG/PNG/WebP，最大 2MB）
            </p>
          </div>

          {/* ===== 签到统计卡片 ===== */}
          {checkinStats && (
            <div className="card-shine mb-6 rounded-2xl bg-[#3D3426]/80 p-6 backdrop-blur-sm">
              <h2 className="mb-5 text-center text-lg font-bold text-[#F5E6C8]">
                🔥 签到统计
              </h2>

              {/* 大数字：连续天数 */}
              <div className="mb-5 flex flex-col items-center">
                <span className="gradient-text text-5xl font-black">
                  {checkinStats.currentStreak}
                </span>
                <span className="mt-1 text-sm text-[#8A7D6B]">天连续签到</span>
              </div>

              {/* 统计行 */}
              <div className="mb-5 flex justify-around">
                <div className="text-center">
                  <span className="block text-2xl font-bold text-[#F5E6C8]">
                    {checkinStats.totalCheckins}
                  </span>
                  <span className="text-xs text-[#8A7D6B]">总签到次数</span>
                </div>
                <div className="text-center">
                  <span className="block text-sm font-semibold text-[#B8A88A]">
                    {checkinStats.lastCheckin || "—"}
                  </span>
                  <span className="text-xs text-[#8A7D6B]">上次签到</span>
                </div>
                <div className="text-center">
                  <span className="block text-2xl">
                    {checkinStats.todayCheckedIn ? "✅" : "⭕"}
                  </span>
                  <span className="text-xs text-[#8A7D6B]">今日签到</span>
                </div>
              </div>

              {/* 最近 7 天日历 */}
              {checkinStats.recentDays && (
                <>
                  <div className="mb-3 border-t border-[rgba(212,175,55,0.1)]" />
                  <p className="mb-3 text-center text-xs text-[#8A7D6B]">
                    最近 7 天
                  </p>
                  <div className="flex justify-center gap-2">
                    {Object.entries(checkinStats.recentDays).map(([date, checked]) => {
                      const dayLabel = new Date(date + "T12:00:00").toLocaleDateString("zh-CN", { weekday: "short" });
                      const dayNum = date.slice(8, 10);
                      return (
                        <div
                          key={date}
                          className={`
                            flex flex-col items-center gap-0.5 rounded-lg px-2 py-1.5
                            ${checked
                              ? "border border-[rgba(212,175,55,0.3)] bg-[rgba(212,175,55,0.1)]"
                              : "border border-[rgba(138,125,107,0.15)] bg-[#2A2318]/50"
                            }
                          `}
                        >
                          <span className="text-[10px] text-[#8A7D6B]">{dayLabel}</span>
                          <span className={`text-xs font-bold ${checked ? "text-[#D4AF37]" : "text-[#5C4F3D]"}`}>
                            {dayNum}
                          </span>
                          <span className="text-sm">{checked ? "✅" : "⭕"}</span>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          )}

          {/* 好友统计卡片 */}
          <div className="card-shine mb-6 rounded-2xl bg-[#3D3426]/80 p-5 backdrop-blur-sm">
            <h2 className="mb-4 text-center text-lg font-bold text-[#F5E6C8]">
              👥 好友
            </h2>
            <div className="flex justify-around">
              <div className="text-center">
                <span className="block text-2xl font-bold text-[#F5E6C8]">
                  {friendCount}
                </span>
                <span className="text-xs text-[#8A7D6B]">我的好友</span>
              </div>
              <div className="text-center">
                <span className="block text-2xl font-bold gradient-text">
                  {myRank !== null ? `第 ${myRank} 名` : "—"}
                </span>
                <span className="text-xs text-[#8A7D6B]">我的排名</span>
              </div>
            </div>
          </div>

          {/* 资料卡片 */}
          <div className="card-shine rounded-2xl bg-[#3D3426]/80 p-6 backdrop-blur-sm">
            {/* 姓名 */}
            <div className="mb-6">
              <label className="mb-2 block text-sm font-medium text-[#B8A88A]">
                姓名
              </label>
              {editingName ? (
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleSaveName()}
                    className="gold-input flex-1"
                    maxLength={50}
                    autoFocus
                  />
                  <button
                    onClick={handleSaveName}
                    disabled={savingName}
                    className="glow-button rounded-xl px-4 py-2 text-sm"
                  >
                    {savingName ? (
                      <div className="gold-spinner-sm border-[#1a1510]/30 border-t-[#1a1510]" />
                    ) : (
                      "保存"
                    )}
                  </button>
                  <button
                    onClick={() => {
                      setEditingName(false);
                      fetchProfile();
                    }}
                    className="rounded-xl border border-[rgba(212,175,55,0.2)] px-4 py-2 text-sm text-[#B8A88A] transition-colors hover:bg-[rgba(212,175,55,0.05)]"
                  >
                    取消
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-between">
                  <span className="text-lg text-[#F5E6C8]">
                    {name || "未设置"}
                  </span>
                  <button
                    onClick={() => setEditingName(true)}
                    className="text-sm text-[#D4AF37] transition-colors hover:text-[#FFD700]"
                  >
                    编辑
                  </button>
                </div>
              )}
            </div>

            <div className="mb-6 border-t border-[rgba(212,175,55,0.1)]" />

            {/* 邮箱 */}
            <div className="mb-6">
              <label className="mb-2 block text-sm font-medium text-[#B8A88A]">
                邮箱
              </label>
              <span className="text-[#F5E6C8]">{email}</span>
            </div>

            <div className="mb-6 border-t border-[rgba(212,175,55,0.1)]" />

            {/* 登录方式 */}
            <div className="mb-6">
              <label className="mb-2 block text-sm font-medium text-[#B8A88A]">
                登录方式
              </label>
              <span className="inline-flex items-center gap-2 rounded-full border border-[rgba(212,175,55,0.2)] bg-[#2A2318] px-3 py-1 text-sm text-[#C9A961]">
                {provider === "google" ? (
                  <>
                    <svg className="h-4 w-4" viewBox="0 0 24 24">
                      <path fill="#D4AF37" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" />
                      <path fill="#C9A961" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                    </svg>
                    Google
                  </>
                ) : (
                  <>📧 邮箱验证码</>
                )}
              </span>
            </div>

            <div className="mb-6 border-t border-[rgba(212,175,55,0.1)]" />

            {/* 注册时间 */}
            <div className="mb-6">
              <label className="mb-2 block text-sm font-medium text-[#B8A88A]">
                加入时间
              </label>
              <span className="text-[#F5E6C8]">{createdAt || "加载中..."}</span>
            </div>
          </div>

          {/* 退出登录按钮 */}
          <button
            onClick={handleSignOut}
            className="mt-8 w-full rounded-xl border border-[rgba(220,107,107,0.3)] bg-[rgba(220,107,107,0.05)] px-6 py-3.5 text-base font-semibold text-[#DC6B6B] transition-all hover:border-[rgba(220,107,107,0.5)] hover:bg-[rgba(220,107,107,0.1)]"
          >
            退出登录
          </button>

          {/* 版本信息 */}
          <p className="mt-6 text-center text-xs text-[#5C4F3D]">
            自律！v0.4.0 · Phase 4
          </p>
        </div>
      </main>
    </>
  );
}
