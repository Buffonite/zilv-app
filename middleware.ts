// 路由保护中间件
// - 保护 /profile 和 /app/* 路径（需要登录）
// - 已登录用户访问 /auth/signin 重定向到首页

import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

export default withAuth(
  function middleware(req) {
    const { pathname } = req.nextUrl;
    const token = req.nextauth.token;

    // 已登录用户访问登录页 → 重定向到首页
    if (pathname.startsWith("/auth/signin") && token) {
      return NextResponse.redirect(new URL("/", req.url));
    }

    return NextResponse.next();
  },
  {
    callbacks: {
      authorized({ req, token }) {
        const { pathname } = req.nextUrl;

        // 登录页面不需要认证
        if (pathname.startsWith("/auth/")) {
          return true;
        }

        // /profile 和 /app/* 需要登录
        if (pathname.startsWith("/profile") || pathname.startsWith("/app")) {
          return !!token;
        }

        // 其他页面不需要认证
        return true;
      },
    },
  }
);

export const config = {
  matcher: ["/profile/:path*", "/app/:path*", "/auth/:path*"],
};
