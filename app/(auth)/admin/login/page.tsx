"use client";

import type { FormEvent } from "react";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Lock, Mail, ShieldCheck } from "lucide-react";
import { authService } from "@/services/auth.service";
import { ApiError } from "@/services/api-client";
import {
  applySessionUser,
  landingPathForRole,
  safeReturnPath,
} from "@/lib/session";
import {
  SEEDED_ACCOUNTS,
  authenticateLocalAccount,
  toSessionUser,
} from "@/lib/auth-accounts";

const BACKOFFICE_ROLES = [1, 2, 3, 5];
const BACKOFFICE_ACCOUNTS = SEEDED_ACCOUNTS.filter((acc) =>
  BACKOFFICE_ROLES.includes(acc.roleId),
);

function BackOfficeLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnTo = searchParams.get("returnTo");

  const [email, setEmail] = useState("admin@concertgo.id");
  const [password, setPassword] = useState("coklat123");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function redirectAfterLogin(roleId?: number | null) {
    const target = safeReturnPath(returnTo, roleId);
    router.replace(target);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || password.length < 4) {
      setError("Masukkan email dan kata sandi akun operasional Anda.");
      return;
    }

    setLoading(true);
    try {
      const session = await authService.login({
        email: cleanEmail,
        password,
      });
      if (!session.user.roleId || !BACKOFFICE_ROLES.includes(session.user.roleId)) {
        await authService.logout().catch(() => {});
        setError(
          "Akun ini adalah akun Penonton. Silakan masuk melalui halaman utama Concert-Go.",
        );
        setLoading(false);
        return;
      }
      applySessionUser(session.user, "backend");
      redirectAfterLogin(session.user.roleId);
    } catch (err: unknown) {
      const offline =
        err instanceof TypeError ||
        (err instanceof ApiError && [0, 502, 503, 504].includes(err.status));
      if (!offline) {
        setError(
          err instanceof Error
            ? err.message
            : "Email atau kata sandi tidak sesuai.",
        );
        setLoading(false);
        return;
      }

      const result = authenticateLocalAccount(cleanEmail, password);
      if ("error" in result) {
        setError(result.error);
        setLoading(false);
        return;
      }
      if (
        !result.user.roleId ||
        !BACKOFFICE_ROLES.includes(result.user.roleId)
      ) {
        setError(
          "Akun Penonton tidak memiliki akses ke portal Back Office. Gunakan pop-up masuk di Beranda.",
        );
        setLoading(false);
        return;
      }
      applySessionUser(result.user, "local");
      redirectAfterLogin(result.user.roleId);
    } finally {
      setLoading(false);
    }
  }

  function handleQuickBackOfficeLogin(accEmail: string) {
    const found = BACKOFFICE_ACCOUNTS.find((a) => a.email === accEmail);
    if (!found) return;
    const user = toSessionUser(found);
    applySessionUser(user, "local");
    router.replace(landingPathForRole(found.roleId));
  }

  return (
    <main
      className="flex min-h-screen flex-col items-center justify-center px-4 py-10"
      style={{
        background:
          "radial-gradient(circle at 18% 15%, rgba(212, 169, 119, 0.16), transparent 42%), radial-gradient(circle at 82% 85%, rgba(184, 122, 75, 0.14), transparent 45%), #2A1C14",
      }}
    >
      <div className="w-full max-w-md space-y-6">
        {/* Brand Header */}
        <div className="text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-3 text-left"
            aria-label="Concert-Go"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[rgba(250,246,240,0.2)] bg-[rgba(250,246,240,0.1)] p-1.5 shadow-md">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/image/Logo.png"
                alt=""
                width={38}
                height={38}
                className="h-full w-full object-contain"
              />
            </span>
            <span>
              <strong className="block font-serif text-2xl font-bold leading-none text-[#FAF6F0]">
                Concert-Go
              </strong>
              <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#D4A977]">
                Back Office Portal
              </span>
            </span>
          </Link>
        </div>

        {/* Login Card */}
        <section className="rounded-3xl border border-[rgba(212,169,119,0.25)] bg-[#FAF6F0] p-7 text-[#2A1C14] shadow-2xl sm:p-8">
          <div className="mb-6 space-y-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F3ECE1] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#9A5530]">
              <ShieldCheck size={13} /> Akses Internal Tim
            </span>
            <h1 className="font-serif text-2xl font-bold text-[#2A1C14]">
              Masuk Portal Back Office
            </h1>
            <p className="text-xs leading-relaxed text-[#7A5E4B]">
              Khusus <strong>Admin</strong>, <strong>Organizer</strong>, dan{" "}
              <strong>Staff Gate Scanner</strong> Concert-Go.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-[rgba(154,85,48,0.3)] bg-[#F7E8DE] px-3.5 py-2.5 text-xs font-semibold text-[#9A5530]"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block space-y-1.5 text-xs font-bold text-[#4A3426]">
              <span>Email Operasional</span>
              <div className="relative">
                <Mail
                  size={15}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#7A5E4B]"
                />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@concertgo.id"
                  className="demo-input !pl-10"
                />
              </div>
            </label>

            <label className="block space-y-1.5 text-xs font-bold text-[#4A3426]">
              <span>Kata Sandi</span>
              <div className="relative">
                <Lock
                  size={15}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#7A5E4B]"
                />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan kata sandi"
                  className="demo-input !pl-10 !pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Sembunyikan sandi" : "Lihat sandi"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#7A5E4B] hover:text-[#2A1C14]"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </label>

            <button
              type="submit"
              disabled={loading}
              className="cg-btn cg-btn-primary cg-btn-lg w-full"
            >
              {loading ? "Memverifikasi Akses..." : "Masuk ke Back Office"}
            </button>
          </form>

          {/* Direct Back-Office Role Switcher */}
          <div className="mt-6 border-t border-dashed border-[rgba(42,28,20,0.16)] pt-4">
            <p className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-[#7A5E4B]">
              Akses Cepat Peran Back Office
            </p>
            <div className="grid grid-cols-3 gap-2">
              {BACKOFFICE_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => handleQuickBackOfficeLogin(acc.email)}
                  className="rounded-xl border border-[rgba(42,28,20,0.12)] bg-[#F3ECE1] px-2.5 py-2 text-left transition hover:border-[#B87A4B] hover:bg-[#FFFDF9]"
                >
                  <span className="block text-xs font-bold text-[#2A1C14]">
                    {acc.roleLabel}
                  </span>
                  <span className="block truncate font-mono text-[10px] text-[#7A5E4B]">
                    {acc.email.split("@")[0]}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </section>

        <div className="flex items-center justify-between px-2 text-xs text-[#FAF6F0]/70">
          <Link href="/" className="hover:text-[#D4A977] hover:underline">
            ← Kembali ke Situs Publik
          </Link>
          <Link
            href="/reset-password"
            className="hover:text-[#D4A977] hover:underline"
          >
            Lupa kata sandi?
          </Link>
        </div>
      </div>
    </main>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-[#2A1C14] text-[#FAF6F0]">
          Memuat Portal Back Office...
        </main>
      }
    >
      <BackOfficeLoginForm />
    </Suspense>
  );
}
