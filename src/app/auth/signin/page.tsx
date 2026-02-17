"use client";

// 登录页面 - 支持 Google OAuth + 邮箱验证码
import { Suspense, useState, useRef, useEffect } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import toast from "react-hot-toast";

type AuthStep = "choose" | "email-input" | "code-input";

// 包装组件以支持 Suspense
export default function SignInPageWrapper() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#2A2318]">
          <div className="gold-spinner" />
        </div>
      }
    >
      <SignInPage />
    </Suspense>
  );
}

function SignInPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const error = searchParams.get("error");

  const [step, setStep] = useState<AuthStep>("choose");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState(["", "", "", "", "", ""]);
  const [loading, setLoading] = useState(false);
  const [sendingCode, setSendingCode] = useState(false);
  const [countdown, setCountdown] = useState(0);

  const codeRefs = useRef<(HTMLInputElement | null)[]>([]);

  // 显示错误信息
  useEffect(() => {
    if (error) {
      const errorMessages: Record<string, string> = {
        CredentialsSignin: "验证码无效或已过期",
        OAuthAccountNotLinked: "该邮箱已使用其他方式注册",
        Default: "登录失败，请重试",
      };
      toast.error(errorMessages[error] || errorMessages.Default);
    }
  }, [error]);

  // 倒计时
  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  // Google 登录
  const handleGoogleSignIn = async () => {
    setLoading(true);
    try {
      await signIn("google", { callbackUrl: "/" });
    } catch {
      toast.error("Google 登录失败");
      setLoading(false);
    }
  };

  // 发送验证码
  const handleSendCode = async () => {
    if (!email.trim()) {
      toast.error("请输入邮箱地址");
      return;
    }

    setSendingCode(true);
    try {
      const res = await fetch("/api/auth/send-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });

      const data = await res.json();

      if (data.success) {
        toast.success("验证码已发送！");
        setStep("code-input");
        setCountdown(60);
        // 聚焦第一个输入框
        setTimeout(() => codeRefs.current[0]?.focus(), 100);
      } else {
        toast.error(data.error || "发送失败");
      }
    } catch {
      toast.error("网络错误，请重试");
    } finally {
      setSendingCode(false);
    }
  };

  // 验证码输入处理
  const handleCodeChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;

    const newCode = [...code];
    newCode[index] = value.slice(-1);
    setCode(newCode);

    // 自动跳到下一格
    if (value && index < 5) {
      codeRefs.current[index + 1]?.focus();
    }

    // 自动提交
    if (value && index === 5) {
      const fullCode = newCode.join("");
      if (fullCode.length === 6) {
        handleVerifyCode(fullCode);
      }
    }
  };

  // 退格键处理
  const handleCodeKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !code[index] && index > 0) {
      codeRefs.current[index - 1]?.focus();
    }
  };

  // 粘贴处理
  const handleCodePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (pasted.length === 6) {
      const newCode = pasted.split("");
      setCode(newCode);
      handleVerifyCode(pasted);
    }
  };

  // 验证码登录
  const handleVerifyCode = async (fullCode: string) => {
    setLoading(true);
    try {
      const result = await signIn("email-code", {
        email: email.trim(),
        code: fullCode,
        redirect: false,
      });

      if (result?.ok) {
        toast.success("登录成功！");
        router.push("/");
        router.refresh();
      } else {
        toast.error("验证码无效或已过期");
        setCode(["", "", "", "", "", ""]);
        codeRefs.current[0]?.focus();
      }
    } catch {
      toast.error("登录失败，请重试");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#2A2318] px-4">
      {/* 背景装饰 */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="animate-drift absolute -left-32 -top-32 h-96 w-96 rounded-full bg-[#D4AF37]/5 blur-3xl" />
        <div
          className="animate-drift absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-[#B8860B]/5 blur-3xl"
          style={{ animationDelay: "-10s" }}
        />
      </div>

      <div className="relative z-10 w-full max-w-sm">
        {/* Logo */}
        <div className="mb-8 flex flex-col items-center">
          <div className="animate-float mb-4">
            <Image
              src="/logo.png"
              alt="自律！"
              width={96}
              height={96}
              className="rounded-2xl shadow-2xl shadow-[#D4AF37]/20"
              priority
            />
          </div>
          <h1 className="gradient-text text-4xl font-black">自律！</h1>
          <p className="mt-2 text-sm text-[#B8A88A]">登录以开始你的自律之旅</p>
        </div>

        {/* 登录卡片 */}
        <div className="card-shine rounded-2xl bg-[#3D3426]/80 p-6 backdrop-blur-sm">
          {/* 步骤一：选择登录方式 */}
          {step === "choose" && (
            <div className="space-y-4">
              {/* Google 登录 */}
              <button
                onClick={handleGoogleSignIn}
                disabled={loading}
                className="glow-button flex w-full items-center justify-center gap-3 rounded-xl px-6 py-3.5 text-base font-bold"
              >
                {loading ? (
                  <div className="gold-spinner-sm border-[#1a1510]/30 border-t-[#1a1510]" />
                ) : (
                  <>
                    <svg className="h-5 w-5" viewBox="0 0 24 24">
                      <path
                        fill="#1a1510"
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
                      />
                      <path
                        fill="#1a1510"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      />
                      <path
                        fill="#1a1510"
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                      />
                      <path
                        fill="#1a1510"
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                      />
                    </svg>
                    使用 Google 登录
                  </>
                )}
              </button>

              {/* 分隔线 */}
              <div className="flex items-center gap-3">
                <div className="h-px flex-1 bg-[rgba(212,175,55,0.15)]" />
                <span className="text-xs text-[#8A7D6B]">或</span>
                <div className="h-px flex-1 bg-[rgba(212,175,55,0.15)]" />
              </div>

              {/* 邮箱登录 */}
              <button
                onClick={() => setStep("email-input")}
                disabled={loading}
                className="outline-button w-full rounded-xl px-6 py-3.5 text-base"
              >
                📧 使用邮箱登录
              </button>
            </div>
          )}

          {/* 步骤二：输入邮箱 */}
          {step === "email-input" && (
            <div className="space-y-4">
              <button
                onClick={() => setStep("choose")}
                className="flex items-center gap-1 text-sm text-[#B8A88A] transition-colors hover:text-[#D4AF37]"
              >
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
                返回
              </button>

              <div>
                <label className="mb-2 block text-sm font-medium text-[#B8A88A]">
                  邮箱地址
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSendCode()}
                  placeholder="请输入你的邮箱"
                  className="gold-input"
                  autoFocus
                />
              </div>

              <button
                onClick={handleSendCode}
                disabled={sendingCode || !email.trim()}
                className="glow-button w-full rounded-xl px-6 py-3.5 text-base font-bold"
              >
                {sendingCode ? (
                  <span className="flex items-center justify-center gap-2">
                    <div className="gold-spinner-sm border-[#1a1510]/30 border-t-[#1a1510]" />
                    发送中...
                  </span>
                ) : (
                  "发送验证码"
                )}
              </button>
            </div>
          )}

          {/* 步骤三：输入验证码 */}
          {step === "code-input" && (
            <div className="space-y-4">
              <button
                onClick={() => {
                  setStep("email-input");
                  setCode(["", "", "", "", "", ""]);
                }}
                className="flex items-center gap-1 text-sm text-[#B8A88A] transition-colors hover:text-[#D4AF37]"
              >
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
                返回
              </button>

              <div className="text-center">
                <p className="text-sm text-[#B8A88A]">验证码已发送到</p>
                <p className="mt-1 font-medium text-[#D4AF37]">{email}</p>
              </div>

              {/* 6 位验证码输入 */}
              <div className="flex justify-center gap-2" onPaste={handleCodePaste}>
                {code.map((digit, i) => (
                  <input
                    key={i}
                    ref={(el) => { codeRefs.current[i] = el; }}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleCodeChange(i, e.target.value)}
                    onKeyDown={(e) => handleCodeKeyDown(i, e)}
                    className="h-14 w-11 rounded-xl border border-[rgba(212,175,55,0.3)] bg-[#2A2318] text-center text-2xl font-bold text-[#D4AF37] outline-none transition-all focus:border-[#D4AF37] focus:shadow-[0_0_0_3px_rgba(212,175,55,0.15)]"
                  />
                ))}
              </div>

              {loading && (
                <div className="flex justify-center">
                  <div className="gold-spinner" />
                </div>
              )}

              {/* 重新发送 */}
              <div className="text-center">
                {countdown > 0 ? (
                  <p className="text-sm text-[#8A7D6B]">
                    {countdown} 秒后可重新发送
                  </p>
                ) : (
                  <button
                    onClick={handleSendCode}
                    disabled={sendingCode}
                    className="text-sm text-[#D4AF37] underline-offset-2 transition-colors hover:text-[#FFD700] hover:underline"
                  >
                    重新发送验证码
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* 底部提示 */}
        <p className="mt-6 text-center text-xs text-[#5C4F3D]">
          登录即表示你同意使用条款和隐私政策
        </p>
      </div>
    </main>
  );
}
