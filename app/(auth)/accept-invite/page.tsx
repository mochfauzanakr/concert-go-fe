"use client";

import { Suspense, useEffect, useRef, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { userService, type Invite } from "@/services/user.service";
import { passwordError } from "@/lib/password-validation";
import { usePlatformReady, usePlatformStore } from "@/lib/store/platformStore";
import { inviteStatus } from "@/lib/domain/model";
import { Button, Message, inputClass } from "@/components/ui/PlatformUI";

function AcceptInviteForm() {
  const token = useSearchParams().get("token") || "";
  const ready = usePlatformReady();
  const store = usePlatformStore();
  const localInvite = store.invites.find((item) => item.token === token);
  const isLocalToken = Boolean(localInvite) || token.startsWith("cg-inv-");

  const [invite, setInvite] = useState<Invite | null>(null);
  const [feedback, setFeedback] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);
  const [loading, setLoading] = useState(!isLocalToken);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const busy = useRef(false);

  useEffect(() => {
    if (isLocalToken) {
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    setInvite(null);
    setFeedback(null);
    setDone(false);
    if (!token) {
      setFeedback({
        kind: "error",
        text: "Tautan undangan tidak memiliki token. Buka tautan lengkap dari email undangan.",
      });
      setLoading(false);
      return;
    }
    userService
      .validateInvite(token)
      .then((data) => {
        if (active) setInvite(data);
      })
      .catch((err: unknown) => {
        if (active) {
          setFeedback({
            kind: "error",
            text:
              err instanceof Error ? err.message : "Undangan tidak valid.",
          });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token, isLocalToken]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current) return;
    const data = new FormData(event.currentTarget);
    const name = String(data.get("name") || "").trim();
    const password = String(data.get("password") || "");
    const confirmPassword = String(data.get("confirmPassword") || "");
    const invalid = passwordError(password);
    if (invalid || password !== confirmPassword) {
      setFeedback({
        kind: "error",
        text: invalid || "Konfirmasi kata sandi tidak cocok.",
      });
      return;
    }

    busy.current = true;
    setSaving(true);
    setFeedback(null);
    try {
      if (isLocalToken) {
        store.acceptInvite(token, name);
        setDone(true);
        setFeedback({
          kind: "success",
          text: "Akun berhasil diaktifkan. Silakan masuk menggunakan email Anda.",
        });
      } else {
        await userService.acceptInvite({
          token,
          name,
          password,
          confirmPassword,
        });
        setDone(true);
        setFeedback({
          kind: "success",
          text: "Akun berhasil diaktifkan. Silakan masuk ke Concert-Go.",
        });
      }
    } catch (err) {
      setFeedback({
        kind: "error",
        text: err instanceof Error ? err.message : "Aktivasi akun gagal.",
      });
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  const activeInvite = isLocalToken
    ? localInvite && inviteStatus(localInvite) === "pending"
      ? { email: localInvite.email, role: localInvite.role }
      : null
    : invite;

  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--bg-cream-primary)] p-6 text-[var(--brown-espresso)]">
      <section className="w-full max-w-md space-y-5 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] p-8 shadow-md">
        <div className="space-y-1">
          <span className="cg-section-kicker">Undangan Tim Concert-Go</span>
          <h1 className="font-serif text-3xl font-bold">Aktivasi Akun</h1>
        </div>

        {(loading || (isLocalToken && !ready)) && (
          <p role="status" className="text-sm text-[var(--brown-mocha)]">
            Memeriksa tautan undangan...
          </p>
        )}

        <Message feedback={feedback} onClose={() => setFeedback(null)} />

        {done ? (
          <div className="space-y-4">
            <p className="text-sm text-[var(--brown-cocoa)]">
              Akun Anda sudah aktif dan siap digunakan untuk mengakses workspace
              Concert-Go.
            </p>
            <Link href="/sign-in" className="cg-btn cg-btn-primary cg-btn-lg w-full">
              Masuk ke Akun
            </Link>
          </div>
        ) : !loading && activeInvite ? (
          <>
            <p className="rounded-2xl bg-[var(--bg-cream-secondary)] px-4 py-3 text-sm text-[var(--brown-cocoa)]">
              Anda diundang sebagai{" "}
              <strong className="text-[var(--brown-espresso)]">
                {activeInvite.role}
              </strong>{" "}
              untuk email{" "}
              <strong className="break-all text-[var(--brown-espresso)]">
                {activeInvite.email}
              </strong>
              .
            </p>
            <form onSubmit={submit} className="space-y-4">
              <label className="block space-y-1 text-xs font-bold text-[var(--brown-cocoa)]">
                <span>Nama Lengkap</span>
                <input
                  name="name"
                  required
                  minLength={2}
                  maxLength={100}
                  autoComplete="name"
                  className={inputClass}
                />
              </label>
              <label className="block space-y-1 text-xs font-bold text-[var(--brown-cocoa)]">
                <span>Kata Sandi</span>
                <input
                  name="password"
                  type="password"
                  required
                  autoComplete="new-password"
                  className={inputClass}
                />
              </label>
              <label className="block space-y-1 text-xs font-bold text-[var(--brown-cocoa)]">
                <span>Konfirmasi Kata Sandi</span>
                <input
                  name="confirmPassword"
                  type="password"
                  required
                  autoComplete="new-password"
                  className={inputClass}
                />
              </label>
              <Button type="submit" disabled={saving} className="w-full">
                {saving ? "Mengaktifkan..." : "Aktifkan Akun"}
              </Button>
            </form>
          </>
        ) : !loading ? (
          <div className="space-y-4">
            <p className="text-sm text-[var(--brown-mocha)]">
              Undangan ini sudah kedaluwarsa, dibatalkan, atau tidak valid.
            </p>
            <Link href="/" className="cg-btn cg-btn-secondary cg-btn-sm">
              Kembali ke Beranda
            </Link>
          </div>
        ) : null}
      </section>
    </main>
  );
}

export default function AcceptInvitePage() {
  return (
    <Suspense fallback={<p className="p-10 text-center">Memuat undangan...</p>}>
      <AcceptInviteForm />
    </Suspense>
  );
}
