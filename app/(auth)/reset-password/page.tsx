"use client";

import type { FormEvent, KeyboardEvent } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { authService } from "@/services/auth.service";
import { passwordError } from "@/lib/password-validation";
import { VisitorHeader } from "@/components/layout/VisitorHeader";
import SiteFooter from "@/components/SiteFooter";
import { Button, Message, inputClass } from "@/components/ui/PlatformUI";

type Step = "email" | "otp" | "newPassword" | "done";

export default function ResetPasswordPage() {
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [feedback, setFeedback] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);

  const stepNumber =
    step === "email" ? 1 : step === "otp" ? 2 : step === "newPassword" ? 3 : 4;

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-cream-primary)] text-[var(--brown-espresso)]">
      <VisitorHeader />

      <main className="cg-container flex flex-1 items-center justify-center py-10 sm:py-14">
        <div className="w-full max-w-4xl overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] shadow-xl md:grid md:grid-cols-12">
          {/* Left Editorial Guide Column */}
          <div className="relative hidden overflow-hidden bg-[var(--brown-espresso)] p-8 text-[#FAF6F0] md:col-span-5 md:flex md:flex-col md:justify-between">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/assets/hero-concert.jpg"
              alt="Suasana konser intim Concert-Go"
              className="absolute inset-0 h-full w-full object-cover opacity-30"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#2A1C14] via-[#2A1C14]/80 to-[#2A1C14]/55" />

            <div className="relative z-10">
              <span className="cg-promo-kicker !mb-0">
                <span className="cg-promo-dot" aria-hidden="true" />
                Pusat Pemulihan Akun
              </span>
            </div>

            <div className="relative z-10 my-auto space-y-5 py-8">
              <div>
                <h2 className="font-serif text-2xl font-bold leading-snug text-[#FAF6F0]">
                  Pulihkan Akses E-Ticket Konser Anda dengan Aman
                </h2>
                <p className="mt-2.5 text-xs leading-relaxed text-[#FAF6F0]/75">
                  Akun Concert-Go dilindungi verifikasi OTP 6 digit agar dompet
                  tiket resmi Anda tetap aman.
                </p>
              </div>

              <ol className="space-y-2.5 text-xs">
                {[
                  { n: 1, text: "Masukkan email akun terdaftar" },
                  { n: 2, text: "Verifikasi kode OTP 6 digit" },
                  { n: 3, text: "Buat & simpan kata sandi baru" },
                ].map((item) => {
                  const active = stepNumber >= item.n;
                  return (
                    <li
                      key={item.n}
                      className={`flex items-center gap-3 rounded-xl px-3 py-2.5 transition ${
                        active
                          ? "border border-[#D4A977]/35 bg-[#FAF6F0]/12 text-[#FAF6F0]"
                          : "bg-[#FAF6F0]/[0.04] text-[#FAF6F0]/50"
                      }`}
                    >
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-bold ${
                          active
                            ? "bg-[#D4A977] text-[#2A1C14]"
                            : "bg-[#FAF6F0]/15 text-[#FAF6F0]/70"
                        }`}
                      >
                        {item.n}
                      </span>
                      <span>{item.text}</span>
                    </li>
                  );
                })}
              </ol>
            </div>

            <div className="relative z-10 rounded-2xl border border-[#D4A977]/25 bg-[#FAF6F0]/10 p-4 text-xs text-[#FAF6F0]/85 backdrop-blur-xs">
              Butuh bantuan cepat? Hubungi tim kami melalui{" "}
              <Link
                href="/user/help"
                className="font-bold text-[#D4A977] underline"
              >
                Pusat Bantuan Concert-Go
              </Link>
              .
            </div>
          </div>

          {/* Right Form Container */}
          <div className="flex flex-col justify-center p-7 sm:p-10 md:col-span-7">
            <div className="mb-4">
              <Message feedback={feedback} onClose={() => setFeedback(null)} />
            </div>

            <AnimatePresence mode="wait">
              {step === "email" && (
                <motion.div
                  key="step-email"
                  initial={{ opacity: 0, x: 16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -16 }}
                  transition={{ duration: 0.22 }}
                >
                  <EmailStep
                    email={email}
                    setEmail={setEmail}
                    onSent={() => setStep("otp")}
                    onFeedback={setFeedback}
                  />
                </motion.div>
              )}

              {step === "otp" && (
                <motion.div
                  key="step-otp"
                  initial={{ opacity: 0, x: 16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -16 }}
                  transition={{ duration: 0.22 }}
                >
                  <OTPVerificationStep
                    email={email}
                    onVerified={(code) => {
                      setOtp(code);
                      setStep("newPassword");
                    }}
                    onBack={() => setStep("email")}
                    onFeedback={setFeedback}
                  />
                </motion.div>
              )}

              {step === "newPassword" && (
                <motion.div
                  key="step-newPassword"
                  initial={{ opacity: 0, x: 16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -16 }}
                  transition={{ duration: 0.22 }}
                >
                  <NewPasswordStep
                    email={email.trim()}
                    otp={otp}
                    onBack={() => setStep("otp")}
                    onDone={() => setStep("done")}
                    onFeedback={setFeedback}
                  />
                </motion.div>
              )}

              {step === "done" && (
                <motion.div
                  key="step-done"
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.25 }}
                >
                  <DoneStep email={email} />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}

type FeedbackSetter = (
  fb: { kind: "success" | "error"; text: string } | null,
) => void;

function EmailStep({
  email,
  setEmail,
  onSent,
  onFeedback,
}: {
  email: string;
  setEmail: (v: string) => void;
  onSent: () => void;
  onFeedback: FeedbackSetter;
}) {
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const clean = email.trim();
    if (!clean || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      onFeedback({
        kind: "error",
        text: "Masukkan alamat email yang valid (contoh: nama@email.com).",
      });
      return;
    }

    onFeedback(null);
    setLoading(true);
    try {
      await authService.forgotPassword(clean);
      onFeedback({
        kind: "success",
        text: `Kode verifikasi telah dikirim ke ${clean}.`,
      });
      onSent();
    } catch (err) {
      onFeedback({
        kind: "error",
        text: err instanceof Error ? err.message : "Gagal mengirim kode.",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <div className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--bg-cream-secondary)] text-[var(--accent-caramel)]">
          <KeyRound size={22} />
        </div>
        <h1 className="font-serif text-3xl font-bold text-[var(--brown-espresso)]">
          Lupa Kata Sandi?
        </h1>
        <p className="mt-1.5 text-sm text-[var(--brown-mocha)]">
          Masukkan alamat email akun Concert-Go Anda untuk menerima kode OTP
          pemulihan kata sandi.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <label className="block space-y-1.5 text-xs font-bold text-[var(--brown-cocoa)]">
          <span>Alamat Email Akun</span>
          <div className="relative">
            <Mail
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--brown-mocha)]"
            />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@email.com"
              autoComplete="email"
              className={`${inputClass} !pl-10`}
            />
          </div>
        </label>

        <Button type="submit" disabled={loading} className="w-full">
          {loading ? "Mengirim kode..." : "Kirim Kode Verifikasi"}
        </Button>
      </form>

      <div className="border-t border-[var(--border-subtle)] pt-4 text-center text-xs text-[var(--brown-mocha)]">
        Sudah mengingat kata sandi?{" "}
        <Link
          href="/?auth=login"
          className="font-bold text-[var(--accent-terracotta)] hover:underline"
        >
          Kembali ke halaman masuk
        </Link>
      </div>
    </div>
  );
}

const OTP_LENGTH = 6;
const RESEND_SECONDS = 30;

function OTPVerificationStep({
  email,
  onVerified,
  onBack,
  onFeedback,
}: {
  email: string;
  onVerified: (code: string) => void;
  onBack: () => void;
  onFeedback: FeedbackSetter;
}) {
  const [digits, setDigits] = useState<string[]>(Array(OTP_LENGTH).fill(""));
  const [verifying, setVerifying] = useState(false);
  const [resendIn, setResendIn] = useState(RESEND_SECONDS);
  const inputsRef = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    inputsRef.current[0]?.focus();
  }, []);

  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  function updateDigit(index: number, value: string) {
    const clean = value.replace(/[^0-9]/g, "").slice(-1);
    setDigits((prev) => {
      const next = [...prev];
      next[index] = clean;
      return next;
    });
    if (clean && index < OTP_LENGTH - 1) {
      inputsRef.current[index + 1]?.focus();
    }
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>, index: number) {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      inputsRef.current[index - 1]?.focus();
    }
  }

  function handlePaste(e: React.ClipboardEvent<HTMLDivElement>) {
    const pasted = e.clipboardData
      .getData("text")
      .replace(/[^0-9]/g, "")
      .slice(0, OTP_LENGTH);
    if (!pasted) return;
    e.preventDefault();
    const next = Array(OTP_LENGTH).fill("");
    pasted.split("").forEach((d, i) => {
      next[i] = d;
    });
    setDigits(next);
    inputsRef.current[Math.min(pasted.length, OTP_LENGTH - 1)]?.focus();
  }

  function handleVerify(e: FormEvent) {
    e.preventDefault();
    const code = digits.join("");
    if (code.length < OTP_LENGTH) {
      onFeedback({
        kind: "error",
        text: "Silakan masukkan lengkap 6 digit kode OTP.",
      });
      return;
    }
    onFeedback(null);
    onVerified(code);
  }

  async function handleResend() {
    if (resendIn > 0) return;
    setVerifying(true);
    try {
      await authService.forgotPassword(email.trim());
      setResendIn(RESEND_SECONDS);
      setDigits(Array(OTP_LENGTH).fill(""));
      inputsRef.current[0]?.focus();
      onFeedback({
        kind: "success",
        text: `Kode verifikasi baru telah dikirim ke ${email.trim()}.`,
      });
    } catch (err) {
      onFeedback({
        kind: "error",
        text: err instanceof Error ? err.message : "Gagal mengirim kode.",
      });
    } finally {
      setVerifying(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <div className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--bg-cream-secondary)] text-[var(--accent-caramel)]">
          <ShieldCheck size={22} />
        </div>
        <h2 className="font-serif text-3xl font-bold text-[var(--brown-espresso)]">
          Verifikasi Kode OTP
        </h2>
        <p className="mt-1.5 text-sm text-[var(--brown-mocha)]">
          Masukkan 6 digit kode yang kami kirimkan ke{" "}
          <strong className="text-[var(--brown-espresso)]">{email}</strong>.
        </p>
      </div>

      <form onSubmit={handleVerify} className="space-y-5">
        <div
          className="flex justify-center gap-2 sm:gap-2.5"
          onPaste={handlePaste}
        >
          {digits.map((d, i) => (
            <input
              key={i}
              ref={(el) => {
                inputsRef.current[i] = el;
              }}
              type="text"
              inputMode="numeric"
              maxLength={1}
              aria-label={`Digit OTP ke-${i + 1}`}
              value={d}
              onChange={(e) => updateDigit(i, e.target.value)}
              onKeyDown={(e) => handleKeyDown(e, i)}
              className="h-13 w-11 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-cream-primary)] text-center font-mono text-xl font-bold text-[var(--brown-espresso)] outline-none transition focus:border-[var(--accent-caramel)] focus:bg-[var(--bg-cream-card)] focus:ring-3 focus:ring-[var(--accent-caramel)]/20 sm:h-14 sm:w-12"
            />
          ))}
        </div>

        <Button type="submit" disabled={verifying} className="w-full">
          {verifying ? "Mengirim kode..." : "Lanjutkan"}
        </Button>

        <div className="flex flex-col items-center gap-2 text-xs text-[var(--brown-mocha)]">
          {resendIn > 0 ? (
            <span>
              Kirim ulang kode dalam{" "}
              <strong className="text-[var(--brown-espresso)]">
                {resendIn} detik
              </strong>
            </span>
          ) : (
            <button
              type="button"
              onClick={handleResend}
              className="cursor-pointer font-bold text-[var(--accent-terracotta)] hover:underline"
            >
              Kirim Ulang Kode Sekarang
            </button>
          )}

          <button
            type="button"
            onClick={onBack}
            className="inline-flex cursor-pointer items-center gap-1 text-[var(--brown-cocoa)] hover:text-[var(--accent-terracotta)]"
          >
            <ArrowLeft size={13} /> Ubah alamat email
          </button>
        </div>
      </form>
    </div>
  );
}

function NewPasswordStep({
  email,
  otp,
  onBack,
  onDone,
  onFeedback,
}: {
  email: string;
  otp: string;
  onBack: () => void;
  onDone: () => void;
  onFeedback: FeedbackSetter;
}) {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [saving, setSaving] = useState(false);

  const strength = useMemo(() => {
    if (!password) return 0;
    let score = 0;
    if (password.length >= 8) score += 1;
    if (/[A-Z]/.test(password)) score += 1;
    if (/[0-9]/.test(password)) score += 1;
    if (/[^A-Za-z0-9]/.test(password)) score += 1;
    return score;
  }, [password]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const invalid = passwordError(password);
    if (invalid) {
      onFeedback({ kind: "error", text: invalid });
      return;
    }
    if (confirmPassword !== password) {
      onFeedback({
        kind: "error",
        text: "Konfirmasi kata sandi tidak cocok.",
      });
      return;
    }

    onFeedback(null);
    setSaving(true);
    try {
      await authService.resetPassword(email, otp, password);
      onFeedback({
        kind: "success",
        text: "Kata sandi Anda berhasil diperbarui!",
      });
      onDone();
    } catch (err) {
      onFeedback({
        kind: "error",
        text:
          err instanceof Error ? err.message : "Gagal memperbarui kata sandi.",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <div className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--bg-cream-secondary)] text-[var(--accent-caramel)]">
          <Lock size={22} />
        </div>
        <h2 className="font-serif text-3xl font-bold text-[var(--brown-espresso)]">
          Atur Kata Sandi Baru
        </h2>
        <p className="mt-1.5 text-sm text-[var(--brown-mocha)]">
          Buat kata sandi baru yang kuat untuk melindungi akun Concert-Go Anda.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block space-y-1.5 text-xs font-bold text-[var(--brown-cocoa)]">
          <span>Kata Sandi Baru</span>
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimal 8 karakter"
              autoComplete="new-password"
              className={`${inputClass} !pr-11`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-[var(--brown-mocha)]"
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </label>

        {password && (
          <div className="grid grid-cols-4 gap-1.5">
            {[1, 2, 3, 4].map((lvl) => (
              <span
                key={lvl}
                className={`h-1.5 rounded-full ${
                  lvl <= strength
                    ? strength <= 1
                      ? "bg-[var(--accent-terracotta)]"
                      : strength <= 2
                        ? "bg-[var(--accent-caramel)]"
                        : "bg-[var(--status-sage)]"
                    : "bg-[var(--bg-cream-muted)]"
                }`}
              />
            ))}
          </div>
        )}

        <label className="block space-y-1.5 text-xs font-bold text-[var(--brown-cocoa)]">
          <span>Konfirmasi Kata Sandi Baru</span>
          <div className="relative">
            <input
              type={showConfirm ? "text" : "password"}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Ulangi kata sandi baru"
              autoComplete="new-password"
              className={`${inputClass} !pr-11`}
            />
            <button
              type="button"
              onClick={() => setShowConfirm((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-[var(--brown-mocha)]"
            >
              {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </label>

        <Button type="submit" disabled={saving} className="w-full">
          {saving ? "Menyimpan sandi baru..." : "Simpan Kata Sandi Baru"}
        </Button>

        <button
          type="button"
          onClick={onBack}
          className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-[var(--brown-mocha)] hover:text-[var(--accent-terracotta)]"
        >
          <ArrowLeft size={13} /> Ubah kode OTP
        </button>
      </form>
    </div>
  );
}

function DoneStep({ email }: { email: string }) {
  return (
    <div className="space-y-4 py-6 text-center">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[var(--status-sage-bg)] text-[var(--status-sage)]">
        <CheckCircle2 size={32} />
      </div>
      <h2 className="font-serif text-3xl font-bold text-[var(--brown-espresso)]">
        Kata Sandi Berhasil Diubah!
      </h2>
      <p className="mx-auto max-w-sm text-sm text-[var(--brown-mocha)]">
        Kata sandi baru untuk akun{" "}
        <strong className="text-[var(--brown-espresso)]">
          {email || "Anda"}
        </strong>{" "}
        sudah aktif. Silakan masuk kembali untuk melanjutkan eksplorasi konser.
      </p>
      <div className="pt-2">
        <Link href="/?auth=login" className="cg-btn cg-btn-primary cg-btn-lg w-full">
          Masuk ke Akun Sekarang →
        </Link>
      </div>
    </div>
  );
}
