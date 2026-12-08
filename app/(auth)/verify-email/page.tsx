"use client";

import { useState, useRef, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, MailCheck, RefreshCw } from "lucide-react";
import { authService } from "@/services/auth.service";
import { VisitorHeader } from "@/components/layout/VisitorHeader";
import SiteFooter from "@/components/SiteFooter";
import { Button, Message } from "@/components/ui/PlatformUI";

function VerifyEmailContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const emailParam = searchParams.get("email") || "";

  const [code, setCode] = useState(["", "", "", "", "", ""]);
  const [feedback, setFeedback] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const inputsRef = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    inputsRef.current[0]?.focus();
  }, []);

  const handleChange = (index: number, value: string) => {
    const clean = value.replace(/[^0-9]/g, "").slice(-1);
    const next = [...code];
    next[index] = clean;
    setCode(next);
    setFeedback(null);
    if (clean && index < 5) {
      inputsRef.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>,
  ) => {
    if (e.key === "Backspace" && !code[index] && index > 0) {
      inputsRef.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    const pasted = e.clipboardData
      .getData("text")
      .replace(/[^0-9]/g, "")
      .slice(0, 6);
    if (!pasted) return;
    e.preventDefault();
    const next = Array(6).fill("");
    pasted.split("").forEach((d, idx) => {
      next[idx] = d;
    });
    setCode(next);
    inputsRef.current[Math.min(pasted.length, 5)]?.focus();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const verificationCode = code.join("");

    if (!emailParam) {
      setFeedback({
        kind: "error",
        text: "Alamat email belum tersedia. Silakan daftar ulang melalui halaman beranda.",
      });
      return;
    }

    if (verificationCode.length < 6) {
      setFeedback({
        kind: "error",
        text: "Masukkan lengkap 6 digit kode verifikasi.",
      });
      return;
    }

    setLoading(true);
    try {
      await authService.verifyEmail(emailParam, verificationCode);
      setFeedback({
        kind: "success",
        text: "Verifikasi email berhasil! Mengalihkan ke beranda Concert-Go...",
      });
      setTimeout(() => {
        router.push("/user/homepage");
      }, 1500);
    } catch (err: unknown) {
      setFeedback({
        kind: "error",
        text:
          err instanceof Error
            ? err.message
            : "Kode verifikasi salah atau kedaluwarsa.",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!emailParam) return;
    setResending(true);
    setFeedback(null);
    try {
      await authService.resendVerification(emailParam);
      setFeedback({
        kind: "success",
        text: "Kode verifikasi baru telah dikirim ke email Anda.",
      });
    } catch (err: unknown) {
      setFeedback({
        kind: "error",
        text:
          err instanceof Error
            ? err.message
            : "Gagal mengirim ulang kode verifikasi.",
      });
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-cream-primary)] text-[var(--brown-espresso)]">
      <VisitorHeader />
      <main className="cg-container flex flex-1 items-center justify-center py-12 sm:py-16">
        <section className="w-full max-w-md space-y-6 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] p-7 shadow-lg sm:p-9">
          <div className="text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--brown-espresso)] text-[var(--accent-gold)] shadow-sm">
              <MailCheck size={24} />
            </div>
            <span className="cg-section-kicker">Verifikasi Akun</span>
            <h1 className="font-serif text-3xl font-bold text-[var(--brown-espresso)]">
              Verifikasi Email
            </h1>
            <p className="mt-2 text-sm text-[var(--brown-mocha)]">
              Masukkan 6 digit kode keamanan yang kami kirimkan ke{" "}
              <strong className="break-all text-[var(--brown-espresso)]">
                {emailParam || "email pendaftaran Anda"}
              </strong>
              .
            </p>
          </div>

          <Message feedback={feedback} onClose={() => setFeedback(null)} />

          <form onSubmit={handleSubmit} className="space-y-6">
            <div
              className="flex justify-center gap-2 sm:gap-2.5"
              onPaste={handlePaste}
            >
              {code.map((digit, i) => (
                <input
                  key={i}
                  ref={(el) => {
                    inputsRef.current[i] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  aria-label={`Digit OTP ke-${i + 1}`}
                  value={digit}
                  onChange={(e) => handleChange(i, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(i, e)}
                  className="h-13 w-11 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-cream-primary)] text-center font-mono text-xl font-bold text-[var(--brown-espresso)] outline-none transition focus:border-[var(--accent-caramel)] focus:bg-[var(--bg-cream-card)] focus:ring-3 focus:ring-[var(--accent-caramel)]/20 sm:h-14 sm:w-12"
                />
              ))}
            </div>

            <Button
              type="submit"
              disabled={loading || code.some((d) => !d)}
              className="w-full"
            >
              {loading ? "Memverifikasi..." : "Verifikasi Sekarang"}
            </Button>
          </form>

          <div className="space-y-3 border-t border-[var(--border-subtle)] pt-5 text-center text-xs text-[var(--brown-mocha)]">
            {emailParam && (
              <p>
                Belum menerima kode?{" "}
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={resending}
                  className="inline-flex cursor-pointer items-center gap-1 font-bold text-[var(--accent-terracotta)] hover:underline disabled:opacity-50"
                >
                  <RefreshCw size={12} />
                  {resending ? "Mengirim..." : "Kirim Ulang Kode"}
                </button>
              </p>
            )}
            <Link
              href="/?auth=register"
              className="inline-flex items-center gap-1.5 font-semibold text-[var(--brown-cocoa)] hover:text-[var(--accent-terracotta)]"
            >
              <ArrowLeft size={13} /> Kembali ke Pendaftaran
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[var(--bg-cream-primary)] text-sm text-[var(--brown-mocha)]">
          Menyiapkan halaman verifikasi email...
        </div>
      }
    >
      <VerifyEmailContent />
    </Suspense>
  );
}
