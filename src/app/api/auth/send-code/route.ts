// 发送邮箱验证码 API
// 生成 6 位数字验证码，5 分钟过期
// 防暴力破解：同一邮箱 5 分钟最多 3 次

import { NextRequest, NextResponse } from "next/server";
import nodemailer from "nodemailer";
import prisma from "@/lib/prisma";

// 速率限制：内存存储（生产环境建议用 Redis）
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(email: string): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(email);

  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(email, { count: 1, resetAt: now + 5 * 60 * 1000 });
    return true;
  }

  if (entry.count >= 3) {
    return false;
  }

  entry.count++;
  return true;
}

// 生成 6 位数字验证码
function generateCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email } = body;

    if (!email || typeof email !== "string") {
      return NextResponse.json(
        { success: false, error: "请输入有效的邮箱地址" },
        { status: 400 }
      );
    }

    // 简单邮箱格式验证
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { success: false, error: "邮箱格式不正确" },
        { status: 400 }
      );
    }

    // 速率限制检查
    if (!checkRateLimit(email)) {
      return NextResponse.json(
        { success: false, error: "发送太频繁，请 5 分钟后再试" },
        { status: 429 }
      );
    }

    const code = generateCode();
    const expires = new Date(Date.now() + 5 * 60 * 1000); // 5 分钟过期

    // 删除该邮箱之前的验证码
    await prisma.verificationToken.deleteMany({
      where: { identifier: email },
    });

    // 保存新验证码
    await prisma.verificationToken.create({
      data: {
        identifier: email,
        token: code,
        expires,
      },
    });

    // 发送邮件
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    await transporter.sendMail({
      from: process.env.SMTP_FROM || "自律！App <noreply@zilv.app>",
      to: email,
      subject: "【自律！】您的登录验证码",
      html: `
        <div style="font-family: 'Microsoft YaHei', sans-serif; max-width: 480px; margin: 0 auto; padding: 40px 20px; background: #2A2318; color: #F5E6C8; border-radius: 16px;">
          <div style="text-align: center; margin-bottom: 24px;">
            <h1 style="color: #D4AF37; font-size: 28px; margin: 0;">自律！</h1>
            <p style="color: #B8A88A; font-size: 14px; margin-top: 8px;">每日习惯签到</p>
          </div>
          <div style="background: #3D3426; border: 1px solid rgba(212,175,55,0.3); border-radius: 12px; padding: 24px; text-align: center;">
            <p style="color: #B8A88A; margin: 0 0 16px 0;">您的登录验证码是：</p>
            <div style="font-size: 36px; font-weight: 900; letter-spacing: 8px; color: #D4AF37; padding: 16px; background: #2A2318; border-radius: 8px; display: inline-block;">
              ${code}
            </div>
            <p style="color: #8A7D6B; font-size: 12px; margin-top: 16px;">
              验证码 5 分钟内有效，请勿泄露给他人。
            </p>
          </div>
          <p style="color: #5C4F3D; font-size: 11px; text-align: center; margin-top: 24px;">
            如果这不是您的操作，请忽略此邮件。
          </p>
        </div>
      `,
    });

    return NextResponse.json({
      success: true,
      message: "验证码已发送到您的邮箱",
    });
  } catch (error) {
    console.error("发送验证码失败:", error);
    return NextResponse.json(
      { success: false, error: "发送验证码失败，请稍后重试" },
      { status: 500 }
    );
  }
}
