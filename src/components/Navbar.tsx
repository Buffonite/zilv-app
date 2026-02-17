"use client";

// 导航栏组件 - 金色主题
import { useState, useRef, useEffect } from "react";
import { useSession, signOut } from "next-auth/react";
import { usePathname } from "next/navigation";
import Image from "next/image";
import Link from "next/link";

export default function Navbar() {
  const { data: session, status } = useSession();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // 点击外部关闭菜单
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 border-b border-[rgba(212,175,55,0.15)] bg-[#2A2318]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-3 group">
          <Image
            src="/logo.png"
            alt="自律！"
            width={36}
            height={36}
            className="rounded-lg transition-transform group-hover:scale-105"
          />
          <span className="gradient-text text-xl font-black">自律！</span>
        </Link>

        {/* 右侧 */}
        <div className="flex items-center gap-4">
          {status === "loading" && (
            <div className="gold-spinner-sm" />
          )}

          {/* 导航链接（已登录时显示） */}
          {status === "authenticated" && (
            <Link
              href="/friends"
              className={`text-sm font-semibold transition-colors ${
                pathname === "/friends"
                  ? "text-[#D4AF37]"
                  : "text-[#8A7D6B] hover:text-[#D4AF37]"
              }`}
            >
              好友 👥
            </Link>
          )}

          {status === "unauthenticated" && (
            <Link
              href="/auth/signin"
              className="rounded-full border border-[#D4AF37] px-5 py-2 text-sm font-semibold text-[#D4AF37] transition-all hover:bg-[rgba(212,175,55,0.1)] hover:shadow-[0_0_15px_rgba(212,175,55,0.2)]"
            >
              登录
            </Link>
          )}

          {status === "authenticated" && session?.user && (
            <div className="relative" ref={menuRef}>
              <button
                onClick={() => setMenuOpen(!menuOpen)}
                className="flex items-center gap-2 rounded-full border border-[rgba(212,175,55,0.2)] p-1 pr-3 transition-all hover:border-[rgba(212,175,55,0.4)] hover:bg-[rgba(212,175,55,0.05)]"
              >
                {/* 头像 */}
                <div className="h-8 w-8 overflow-hidden rounded-full bg-[#4A4234]">
                  {session.user.image ? (
                    <Image
                      src={session.user.image}
                      alt="头像"
                      width={32}
                      height={32}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-sm font-bold text-[#D4AF37]">
                      {(session.user.name || session.user.email || "?")[0].toUpperCase()}
                    </div>
                  )}
                </div>
                <span className="text-sm text-[#B8A88A]">
                  {session.user.name || session.user.email?.split("@")[0]}
                </span>
                {/* 箭头 */}
                <svg
                  className={`h-4 w-4 text-[#8A7D6B] transition-transform ${menuOpen ? "rotate-180" : ""}`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {/* 下拉菜单 */}
              {menuOpen && (
                <div className="animate-dropdown absolute right-0 mt-2 w-48 overflow-hidden rounded-xl border border-[rgba(212,175,55,0.2)] bg-[#3D3426] shadow-xl shadow-black/30">
                  <Link
                    href="/profile"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-3 px-4 py-3 text-sm text-[#F5E6C8] transition-colors hover:bg-[rgba(212,175,55,0.1)]"
                  >
                    <svg className="h-4 w-4 text-[#D4AF37]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                    个人资料
                  </Link>
                  <Link
                    href="/friends"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-3 px-4 py-3 text-sm text-[#F5E6C8] transition-colors hover:bg-[rgba(212,175,55,0.1)]"
                  >
                    <svg className="h-4 w-4 text-[#D4AF37]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    好友排行榜
                  </Link>
                  <div className="border-t border-[rgba(212,175,55,0.1)]" />
                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      signOut({ callbackUrl: "/" });
                    }}
                    className="flex w-full items-center gap-3 px-4 py-3 text-sm text-[#DC6B6B] transition-colors hover:bg-[rgba(220,107,107,0.1)]"
                  >
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                    </svg>
                    退出登录
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
