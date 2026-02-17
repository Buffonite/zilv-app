"use client";

// 签到按钮组件 — 金色主题 + 动画效果
import { useState, useEffect, useCallback, useRef } from "react";
import toast from "react-hot-toast";

interface CheckInStats {
  currentStreak: number;
  totalCheckins: number;
  lastCheckin: string | null;
  todayCheckedIn: boolean;
  recentDays: Record<string, boolean>;
}

// 播放"叮"声效果（Web Audio API）
function playDingSound() {
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.type = "sine";
    osc.frequency.setValueAtTime(880, ctx.currentTime); // A5
    osc.frequency.exponentialRampToValueAtTime(1320, ctx.currentTime + 0.1); // E6
    
    gain.gain.setValueAtTime(0.3, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);

    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.5);
  } catch {
    // 忽略音频错误
  }
}

export default function CheckInButton() {
  const [stats, setStats] = useState<CheckInStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [flames, setFlames] = useState<number[]>([]);
  const flameKeyRef = useRef(0);

  // 获取签到统计
  const fetchStats = useCallback(async () => {
    try {
      const res = await fetch("/api/checkin/stats");
      const data = await res.json();
      if (data.success) {
        setStats(data.data);
      }
    } catch {
      // 静默失败
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  // 执行签到
  const handleCheckIn = async () => {
    if (checking || stats?.todayCheckedIn) return;

    setChecking(true);
    try {
      const res = await fetch("/api/checkin", { method: "POST" });
      const data = await res.json();

      if (data.success) {
        // 播放音效
        playDingSound();

        // 触发成功动画
        setShowSuccess(true);
        setTimeout(() => setShowSuccess(false), 1500);

        // 生成飞出的火焰
        const newFlames: number[] = [];
        for (let i = 0; i < 8; i++) {
          newFlames.push(flameKeyRef.current++);
        }
        setFlames(newFlames);
        setTimeout(() => setFlames([]), 2000);

        // 更新统计
        await fetchStats();

        toast.success(`签到成功！连续 ${data.data.currentStreak} 天 🔥`);
      } else {
        toast.error(data.error || "签到失败");
      }
    } catch {
      toast.error("网络错误，请重试");
    } finally {
      setChecking(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center gap-6">
        <div className="h-32 w-32 animate-pulse rounded-full bg-[#3D3426]" />
        <div className="h-6 w-48 animate-pulse rounded bg-[#3D3426]" />
      </div>
    );
  }

  const todayCheckedIn = stats?.todayCheckedIn || false;

  return (
    <div className="flex flex-col items-center gap-8">
      {/* 签到按钮区域 */}
      <div className="relative">
        {/* 飞出的火焰动画 */}
        {flames.map((key, i) => (
          <span
            key={key}
            className="flame-particle"
            style={{
              "--angle": `${(i * 45) - 90}deg`,
              "--distance": `${80 + Math.random() * 40}px`,
              "--delay": `${i * 0.05}s`,
            } as React.CSSProperties}
          >
            🔥
          </span>
        ))}

        {/* 脉冲光圈（签到成功时） */}
        {showSuccess && (
          <div className="checkin-pulse-ring absolute inset-[-20px] rounded-full" />
        )}

        {/* 签到按钮 */}
        <button
          onClick={handleCheckIn}
          disabled={todayCheckedIn || checking}
          className={`
            relative z-10 flex h-36 w-36 flex-col items-center justify-center
            rounded-full text-center transition-all duration-300
            ${todayCheckedIn
              ? "border-2 border-[rgba(138,125,107,0.3)] bg-[#3D3426] text-[#8A7D6B] cursor-default"
              : "checkin-button border-2 border-[rgba(212,175,55,0.4)] text-[#1a1510] shadow-lg shadow-[#D4AF37]/20 hover:scale-110 hover:shadow-[0_0_40px_rgba(212,175,55,0.5)] active:scale-105"
            }
            ${showSuccess ? "checkin-success-pulse" : ""}
            ${checking ? "animate-pulse" : ""}
          `}
        >
          {checking ? (
            <>
              <div className="gold-spinner-sm border-[#1a1510]/30 border-t-[#1a1510] mb-1" />
              <span className="text-sm font-bold">签到中...</span>
            </>
          ) : todayCheckedIn ? (
            <>
              <span className="text-3xl mb-1">✅</span>
              <span className="text-sm font-bold">今日已签到</span>
            </>
          ) : (
            <>
              <span className="text-4xl mb-1">🔥</span>
              <span className="text-xl font-black">签到</span>
            </>
          )}
        </button>
      </div>

      {/* 签到统计 */}
      {stats && (
        <div className="grid grid-cols-3 gap-6 text-center">
          <StatItem
            emoji="🔥"
            label="当前连续"
            value={stats.currentStreak}
            unit="天"
            highlight
          />
          <StatItem
            emoji="📅"
            label="总签到"
            value={stats.totalCheckins}
            unit="次"
          />
          <StatItem
            emoji="⏰"
            label="上次签到"
            value={stats.lastCheckin || "—"}
            isDate
          />
        </div>
      )}

      {/* 最近 7 天签到日历 */}
      {stats?.recentDays && (
        <div className="w-full max-w-sm">
          <p className="mb-3 text-center text-sm text-[#8A7D6B]">最近 7 天</p>
          <div className="flex justify-center gap-2">
            {Object.entries(stats.recentDays).map(([date, checked]) => {
              const dayLabel = new Date(date + "T12:00:00").toLocaleDateString("zh-CN", { weekday: "short" });
              const dayNum = date.slice(8, 10);
              return (
                <div
                  key={date}
                  className={`
                    flex flex-col items-center gap-1 rounded-xl px-2.5 py-2
                    ${checked
                      ? "border border-[rgba(212,175,55,0.3)] bg-[rgba(212,175,55,0.1)]"
                      : "border border-[rgba(138,125,107,0.15)] bg-[#3D3426]/50"
                    }
                  `}
                >
                  <span className="text-xs text-[#8A7D6B]">{dayLabel}</span>
                  <span className={`text-sm font-bold ${checked ? "text-[#D4AF37]" : "text-[#5C4F3D]"}`}>
                    {dayNum}
                  </span>
                  <span className="text-lg">{checked ? "✅" : "⭕"}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// 统计项组件
function StatItem({
  emoji,
  label,
  value,
  unit,
  highlight,
  isDate,
}: {
  emoji: string;
  label: string;
  value: number | string;
  unit?: string;
  highlight?: boolean;
  isDate?: boolean;
}) {
  return (
    <div className="flex flex-col items-center gap-1">
      <span className="text-lg">{emoji}</span>
      <span className="text-xs text-[#8A7D6B]">{label}</span>
      {isDate ? (
        <span className="text-sm font-semibold text-[#B8A88A]">{value}</span>
      ) : (
        <div className="flex items-baseline gap-1">
          <span
            className={`text-2xl font-black ${
              highlight ? "gradient-text" : "text-[#F5E6C8]"
            }`}
          >
            {value}
          </span>
          {unit && <span className="text-xs text-[#8A7D6B]">{unit}</span>}
        </div>
      )}
    </div>
  );
}
