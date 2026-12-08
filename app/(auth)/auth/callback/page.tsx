"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { authService } from "@/services/auth.service";
import { applySessionUser, safeReturnPath } from "@/lib/session";
import { VisitorHeader } from "@/components/layout/VisitorHeader";
import SiteFooter from "@/components/SiteFooter";

export default function GoogleCallbackPage() {
  const started = useRef(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{
    name: string;
    destination: string;
  } | null>(null);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const params = new URLSearchParams(window.location.search);
    window.history.replaceState(null, "", window.location.pathname);
    if (params.get("error")) {
      setError(
        params.get("error") === "access_denied"
          ? "Login Google dibatalkan. Anda dapat mencoba lagi atau masuk dengan email."
          : "Google belum dapat menyelesaikan login. Silakan coba lagi.",
      );
      return;
    }
    if (!params.get("code") || !params.get("state")) {
      setError("Login Google tidak menghasilkan sesi. Silakan masuk kembali.");
      return;
    }
    authService
      .completeGoogleLogin(params.toString())
      .then((user) => {
        applySessionUser(user, "backend");
        const returnTo = sessionStorage.getItem("concertgo_auth_return");
        sessionStorage.removeItem("concertgo_auth_return");
        setResult({
          name: user.name,
          destination: safeReturnPath(returnTo, user.roleId),
        });
      })
      .catch((err: unknown) =>
        setError(err instanceof Error ? err.message : "Login gagal."),
      );
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-cream-primary)] text-[var(--brown-espresso)]">
      <VisitorHeader />
      <main className="cg-container flex flex-1 items-center justify-center py-14">
        <section className="w-full max-w-md space-y-5 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] p-8 text-center shadow-lg">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--bg-cream-secondary)]">
            {result ? (
              <CheckCircle2 size={28} className="text-[var(--status-sage)]" />
            ) : error ? (
              <AlertCircle
                size={28}
                className="text-[var(--accent-terracotta)]"
              />
            ) : (
              <Loader2
                size={26}
                className="animate-spin text-[var(--accent-caramel)]"
              />
            )}
          </div>

          <div className="space-y-1.5">
            <span className="cg-section-kicker">Otentikasi Google</span>
            <h1 className="font-serif text-2xl font-bold text-[var(--brown-espresso)]">
              {result
                ? "Login Google Berhasil"
                : error
                  ? "Login Belum Berhasil"
                  : "Menyelesaikan Login Google"}
            </h1>
          </div>

          {result ? (
            <>
              <p role="status" className="text-sm text-[var(--brown-cocoa)]">
                Selamat datang,{" "}
                <strong className="text-[var(--brown-espresso)]">
                  {result.name}
                </strong>
                . Sesi akun Concert-Go Anda sudah siap.
              </p>
              <Link
                href={result.destination}
                className="cg-btn cg-btn-primary cg-btn-lg w-full"
              >
                Lanjutkan ke Akun →
              </Link>
            </>
          ) : error ? (
            <>
              <p
                role="alert"
                className="rounded-2xl border border-[rgba(154,85,48,0.28)] bg-[var(--status-low-bg)] px-4 py-3 text-sm font-medium text-[var(--accent-terracotta)]"
              >
                {error}
              </p>
              <div className="flex flex-col gap-2.5 sm:flex-row">
                <Link
                  href="/?auth=login"
                  className="cg-btn cg-btn-primary cg-btn-sm flex-1"
                >
                  Kembali ke Masuk
                </Link>
                <Link
                  href="/"
                  className="cg-btn cg-btn-secondary cg-btn-sm flex-1"
                >
                  Beranda
                </Link>
              </div>
            </>
          ) : (
            <p role="status" className="text-sm text-[var(--brown-mocha)]">
              Memeriksa respons Google dan menyiapkan sesi akun Anda...
            </p>
          )}
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
