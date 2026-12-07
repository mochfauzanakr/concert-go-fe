"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { Camera, CheckCircle2, Info, KeyRound, ShieldCheck } from "lucide-react";
import { userService } from "@/services/user.service";
import { useSessionState } from "@/lib/session-state";
import { applySessionUser } from "@/lib/session";
import { ApiError } from "@/services/api-client";
import { Badge, Button, Message, inputClass } from "@/components/ui/PlatformUI";
import {
  compressImageFile,
  roleBadge,
  useUserProfile,
} from "@/lib/userProfile";
import { useAdminProfile } from "@/lib/adminProfile";
import { loadLocalAccounts, saveLocalAccounts } from "@/lib/auth-accounts";

/**
 * Implementasi Profil Akun dari branch dev/auth (commit 818594c / 1c15f8e),
 * menjaga penuh kontrak API (PUT /users/me + verifikasi ulang GET /auth/me),
 * validasi avatar 2 MB, guard race-condition, serta pemisahan mode demo/lokal,
 * dengan tampilan & layout yang disesuaikan dengan tema editorial Concert-Go.
 */
export default function ProfileForm({ admin = false }: { admin?: boolean }) {
  const user = useSessionState((state) => state.user);
  const mode = useSessionState((state) => state.mode);
  const demo = mode === "local";

  const [name, setName] = useState(user?.name || "");
  const [avatar, setAvatar] = useState<File>();
  const [preview, setPreview] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmed, setConfirmed] = useState(true);
  const fileInput = useRef<HTMLInputElement>(null);
  const busy = useRef(false);

  useEffect(() => {
    setName(user?.name || "");
    setAvatar(undefined);
  }, [user?.id, user?.name]);

  useEffect(() => {
    if (!avatar) {
      setPreview("");
      return;
    }
    const url = URL.createObjectURL(avatar);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [avatar]);

  function chooseAvatar(file?: File) {
    setError("");
    setSuccess("");
    setAvatar(undefined);
    if (!file) return;
    if (
      !/\.(jpe?g|png|webp)$/i.test(file.name) ||
      !["image/jpeg", "image/png", "image/webp"].includes(file.type)
    ) {
      setError("Gunakan foto JPG, PNG, atau WebP.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError("Ukuran foto maksimal 2 MB.");
      return;
    }
    setAvatar(file);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current || !user) return;
    const trimmed = name.trim();
    if (trimmed.length < 2 || trimmed.length > 100) {
      setError("Nama harus 2–100 karakter.");
      return;
    }

    busy.current = true;
    setSaving(true);
    setError("");
    setSuccess("");
    const owner = user.id;

    try {
      if (demo) {
        const avatarUrl = avatar
          ? await compressImageFile(avatar, {
              maxWidth: 360,
              maxHeight: 360,
              quality: 0.85,
            })
          : user.avatarUrl ?? null;
        const updated = { ...user, name: trimmed, avatarUrl };
        const accounts = loadLocalAccounts().map((acc) =>
          acc.email.toLowerCase() === user.email.toLowerCase()
            ? { ...acc, name: trimmed }
            : acc,
        );
        saveLocalAccounts(accounts);
        if (admin) {
          useAdminProfile
            .getState()
            .updateProfile({ name: trimmed, avatar: avatarUrl ?? null });
        } else {
          useUserProfile
            .getState()
            .updateProfile({ name: trimmed, avatar: avatarUrl ?? null });
        }
        applySessionUser(updated, "local");
        setAvatar(undefined);
        if (fileInput.current) fileInput.current.value = "";
        setSuccess("Profil demo berhasil disimpan di browser ini.");
        return;
      }

      await userService.updateProfile(trimmed, avatar);
      if (useSessionState.getState().user?.id !== owner) return;
      setConfirmed(false);
      const refreshed = await userService.getProfile();
      if (useSessionState.getState().user?.id !== owner) return;
      applySessionUser(refreshed, "backend");
      setConfirmed(true);
      setAvatar(undefined);
      if (fileInput.current) fileInput.current.value = "";
      setSuccess("Profil berhasil disimpan ke server dan diverifikasi ulang.");
    } catch (err) {
      setError(
        err instanceof ApiError && err.reqId
          ? `${err.message} (ID: ${err.reqId})`
          : err instanceof Error
            ? err.message
            : "Profil belum dapat disimpan.",
      );
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  const displayAvatar = preview || user?.avatarUrl || "";
  const initial = (user?.name || "C").charAt(0).toUpperCase();
  const feedback = error
    ? { kind: "error" as const, text: error }
    : success
      ? { kind: "success" as const, text: success }
      : null;

  return (
    <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] p-6 shadow-xs sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
        <div className="space-y-1">
          <span className="cg-section-kicker">
            {admin ? "Identitas Back Office" : "Identitas Akun Resmi"}
          </span>
          <h2 className="font-serif text-2xl font-bold text-[var(--brown-espresso)] sm:text-3xl">
            Profil akun
          </h2>
          <p className="text-sm text-[var(--brown-mocha)]">
            {demo
              ? "Pratinjau demo. Nama dan foto profil hanya tersimpan di browser ini."
              : "Nama dan foto profil tersimpan di akun Anda pada server."}
          </p>
        </div>
        <Badge tone={demo ? "warn" : "success"}>
          {roleBadge(user?.roleId)}
        </Badge>
      </div>

      <div className="mt-5 space-y-3">
        <Message
          feedback={feedback}
          onClose={() => {
            setError("");
            setSuccess("");
          }}
        />
        {!confirmed && (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-2xl border border-[rgba(184,122,75,0.35)] bg-[#F6EBD8] px-4 py-3 text-sm font-semibold text-[#8A5A2B]"
          >
            <Info size={16} className="mt-0.5 shrink-0" />
            <span>
              Penyimpanan telah diterima, tetapi pembacaan ulang belum berhasil.
              Muat ulang halaman untuk memeriksa data terbaru.
            </span>
          </div>
        )}
      </div>

      <form onSubmit={save} className="mt-6 space-y-6">
        <fieldset disabled={saving} className="space-y-6 disabled:opacity-60">
          {/* Avatar Upload Frame */}
          <div className="flex flex-col gap-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-cream-secondary)]/75 p-5 sm:flex-row sm:items-center">
            <div className="relative shrink-0 self-start">
              {displayAvatar ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={displayAvatar}
                  alt="Foto profil"
                  width={88}
                  height={88}
                  className="h-22 w-22 rounded-full border-3 border-[var(--accent-caramel)] object-cover shadow-md"
                />
              ) : (
                <span
                  className="flex h-22 w-22 items-center justify-center rounded-full border-3 border-[var(--accent-gold)] bg-[var(--brown-espresso)] font-serif text-3xl font-bold text-[var(--accent-gold)] shadow-md"
                  aria-label="Inisial profil"
                >
                  {initial}
                </span>
              )}
              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                aria-label="Pilih foto profil baru"
                className="absolute -bottom-1 -right-1 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border-2 border-[var(--bg-cream-card)] bg-[var(--accent-caramel)] text-white shadow-sm transition hover:bg-[var(--accent-terracotta)]"
              >
                <Camera size={14} />
              </button>
            </div>

            <div className="min-w-0 flex-1 space-y-2">
              <label className="block space-y-1.5 text-xs font-bold text-[var(--brown-cocoa)]">
                <span className="block text-sm font-bold text-[var(--brown-espresso)]">
                  Foto profil
                </span>
                <input
                  aria-label="Foto profil"
                  ref={fileInput}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(event) => {
                    chooseAvatar(event.target.files?.[0]);
                    event.target.value = "";
                  }}
                  className="block max-w-full cursor-pointer text-xs font-normal text-[var(--brown-mocha)] file:mr-3 file:cursor-pointer file:rounded-full file:border file:border-[var(--border-strong)] file:bg-[var(--bg-cream-card)] file:px-3.5 file:py-1.5 file:text-xs file:font-bold file:text-[var(--brown-espresso)] hover:file:bg-[var(--bg-cream-muted)]"
                />
                <span className="block text-xs font-normal text-[var(--brown-mocha)]">
                  JPG, PNG, atau WebP. Maksimal 2 MB.
                </span>
              </label>

              {avatar && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--status-sage-bg)] px-2.5 py-1 text-[11px] font-semibold text-[var(--status-sage)]">
                    <CheckCircle2 size={12} /> Pratinjau foto baru siap disimpan
                  </span>
                  <Button
                    tone="secondary"
                    className="!min-h-8 !px-3 !py-1 !text-xs"
                    onClick={() => setAvatar(undefined)}
                  >
                    Batalkan foto baru
                  </Button>
                </div>
              )}
            </div>
          </div>

          {/* Core Server-Backed Fields (Identical Contract to dev/auth) */}
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="demo-label">
              <span>Nama lengkap</span>
              <input
                className={inputClass}
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  setSuccess("");
                }}
                required
                minLength={2}
                maxLength={100}
                autoComplete="name"
              />
            </label>

            <label className="demo-label">
              <span>Email akun</span>
              <input
                className={`${inputClass} cursor-not-allowed opacity-80`}
                value={user?.email || ""}
                readOnly
                type="email"
                autoComplete="email"
              />
            </label>
          </div>

          <div className="flex items-start gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-cream-primary)] p-4 text-xs leading-relaxed text-[var(--brown-mocha)]">
            <ShieldCheck
              size={16}
              className="mt-0.5 shrink-0 text-[var(--accent-caramel)]"
            />
            <p>
              {demo
                ? "Email dan role demo hanya untuk pratinjau. Formulir ini mengikuti kemampuan profil akun nyata."
                : "Email dan role dikelola melalui sistem akun. Nomor telepon, bio, preferensi musik, dan penghapusan foto belum tersedia melalui API profil."}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-5">
            <Button type="submit" disabled={saving}>
              {saving ? "Menyimpan profil..." : "Simpan profil"}
            </Button>

            <Link
              href={
                admin
                  ? "/admin/dashboard/settings"
                  : "/user/settings?tab=password"
              }
              className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--accent-terracotta)] hover:underline"
            >
              <KeyRound size={15} />
              Pengaturan kata sandi
            </Link>
          </div>
        </fieldset>
      </form>
    </section>
  );
}
