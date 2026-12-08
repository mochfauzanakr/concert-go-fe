"use client";

import { useMemo, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { Eye, EyeOff, KeyRound, ShieldCheck } from "lucide-react";
import { authService } from "@/services/auth.service";
import { passwordError } from "@/lib/password-validation";
import { useSessionState } from "@/lib/session-state";
import { loadLocalAccounts, saveLocalAccounts } from "@/lib/auth-accounts";
import { Button, Message, inputClass } from "@/components/ui/PlatformUI";

export default function AccountSettings() {
  const user = useSessionState((s) => s.user);
  const mode = useSessionState((s) => s.mode);
  const [feedback, setFeedback] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);
  const [saving, setSaving] = useState(false);
  const [newPassValue, setNewPassValue] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const busy = useRef(false);

  const strength = useMemo(() => {
    if (!newPassValue) return 0;
    let score = 0;
    if (newPassValue.length >= 8) score += 1;
    if (/[A-Z]/.test(newPassValue)) score += 1;
    if (/[0-9]/.test(newPassValue)) score += 1;
    if (/[^A-Za-z0-9]/.test(newPassValue)) score += 1;
    return score;
  }, [newPassValue]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    const current = String(fields.get("currentPassword") || "");
    const next = String(fields.get("newPassword") || "");
    const confirm = String(fields.get("confirmPassword") || "");
    setFeedback(null);

    const invalid = passwordError(next);
    if (invalid || next !== confirm) {
      setFeedback({
        kind: "error",
        text: invalid || "Konfirmasi kata sandi tidak cocok.",
      });
      return;
    }

    busy.current = true;
    setSaving(true);
    try {
      if (mode === "local" && user) {
        const accounts = loadLocalAccounts();
        const found = accounts.find(
          (a) => a.email.toLowerCase() === user.email.toLowerCase(),
        );
        if (found && found.password !== current) {
          throw new Error("Kata sandi saat ini tidak sesuai.");
        }
        saveLocalAccounts(
          accounts.map((a) =>
            a.email.toLowerCase() === user.email.toLowerCase()
              ? { ...a, password: next }
              : a,
          ),
        );
        form.reset();
        setNewPassValue("");
        setFeedback({
          kind: "success",
          text: "Kata sandi akun berhasil diperbarui.",
        });
        return;
      }

      await authService.changePassword(current, next, confirm);
      form.reset();
      setNewPassValue("");
      setFeedback({
        kind: "success",
        text: "Kata sandi berhasil diperbarui.",
      });
    } catch (err) {
      setFeedback({
        kind: "error",
        text:
          err instanceof Error
            ? err.message
            : "Kata sandi belum dapat diperbarui.",
      });
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  return (
    <section className="space-y-6 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] p-6 shadow-xs sm:p-8">
      <div className="space-y-1 border-b border-[var(--border-subtle)] pb-5">
        <h2 className="font-serif text-2xl font-bold text-[var(--brown-espresso)] sm:text-3xl">
          Ubah Kata Sandi Akun
        </h2>
        <p className="text-sm text-[var(--brown-mocha)]">
          Nama dan foto profil dapat diubah melalui{" "}
          <Link
            href="/user/profile"
            className="font-semibold text-[var(--accent-terracotta)] underline"
          >
            halaman profil
          </Link>
          . Gunakan formulir di bawah untuk mengganti kata sandi Anda secara
          berkala.
        </p>
      </div>

      <Message feedback={feedback} onClose={() => setFeedback(null)} />

      <form onSubmit={submit}>
        <fieldset disabled={saving} className="space-y-5">
          <label className="block space-y-1.5 text-xs font-bold text-[var(--brown-cocoa)]">
            <span>Kata Sandi Saat Ini</span>
            <div className="relative">
              <input
                name="currentPassword"
                type={showCurrent ? "text" : "password"}
                required
                autoComplete="current-password"
                placeholder="Masukkan kata sandi Anda saat ini"
                className={`${inputClass} !pr-11`}
              />
              <button
                type="button"
                aria-label="Tampilkan kata sandi saat ini"
                onClick={() => setShowCurrent((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-[var(--brown-mocha)] hover:text-[var(--brown-espresso)]"
              >
                {showCurrent ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </label>

          <div className="space-y-2">
            <label className="block space-y-1.5 text-xs font-bold text-[var(--brown-cocoa)]">
              <span>Kata Sandi Baru (min. 8 karakter)</span>
              <div className="relative">
                <input
                  name="newPassword"
                  type={showNew ? "text" : "password"}
                  required
                  minLength={8}
                  maxLength={128}
                  value={newPassValue}
                  onChange={(e) => setNewPassValue(e.target.value)}
                  autoComplete="new-password"
                  placeholder="Kombinasi huruf besar, angka & simbol"
                  className={`${inputClass} !pr-11`}
                />
                <button
                  type="button"
                  aria-label="Tampilkan kata sandi baru"
                  onClick={() => setShowNew((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-[var(--brown-mocha)] hover:text-[var(--brown-espresso)]"
                >
                  {showNew ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </label>

            {newPassValue && (
              <div className="rounded-2xl bg-[var(--bg-cream-secondary)]/70 px-3.5 py-2.5">
                <div className="mb-1.5 flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-[var(--brown-mocha)]">
                    Kekuatan Kata Sandi
                  </span>
                  <span className="font-bold text-[var(--brown-espresso)]">
                    {strength <= 1
                      ? "Lemah"
                      : strength <= 2
                        ? "Cukup"
                        : strength === 3
                          ? "Kuat"
                          : "Sangat Kuat"}
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {[1, 2, 3, 4].map((lvl) => (
                    <span
                      key={lvl}
                      className={`h-1.5 rounded-full transition-colors ${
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
              </div>
            )}
          </div>

          <label className="block space-y-1.5 text-xs font-bold text-[var(--brown-cocoa)]">
            <span>Konfirmasi Kata Sandi Baru</span>
            <div className="relative">
              <input
                name="confirmPassword"
                type={showConfirm ? "text" : "password"}
                required
                minLength={8}
                maxLength={128}
                autoComplete="new-password"
                placeholder="Ketik ulang kata sandi baru"
                className={`${inputClass} !pr-11`}
              />
              <button
                type="button"
                aria-label="Tampilkan konfirmasi kata sandi"
                onClick={() => setShowConfirm((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-[var(--brown-mocha)] hover:text-[var(--brown-espresso)]"
              >
                {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </label>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-5">
            <Button type="submit" disabled={saving}>
              <KeyRound size={15} />
              {saving ? "Menyimpan..." : "Perbarui Kata Sandi"}
            </Button>
            <Link
              href="/user/security"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--accent-terracotta)] hover:underline"
            >
              <ShieldCheck size={14} /> Kelola Sesi Perangkat →
            </Link>
          </div>
        </fieldset>
      </form>
    </section>
  );
}
