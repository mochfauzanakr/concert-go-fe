"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { userService, type Invite } from "@/services/user.service";
import { useSessionState } from "@/lib/session-state";
import { inviteRoles } from "@/lib/user-permissions";
import { ApiError } from "@/services/api-client";
import { usePlatformReady, usePlatformStore } from "@/lib/store/platformStore";
import { dateTime, inviteStatus } from "@/lib/domain/model";
import type { AppRole } from "@/lib/domain/types";
import {
  Badge,
  Button,
  Heading,
  Message,
  inputClass,
} from "@/components/ui/PlatformUI";

export default function InvitationsForm() {
  const actor = useSessionState((state) => state.user);
  const mode = useSessionState((state) => state.mode);
  const ready = usePlatformReady();
  const store = usePlatformStore();

  const allowedRoles = inviteRoles(actor?.roleId);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState(allowedRoles[0] || "ORGANIZER");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);
  const [sent, setSent] = useState<Invite | null>(null);
  const [generatedToken, setGeneratedToken] = useState("");
  const busy = useRef(false);

  const effectiveRole = allowedRoles.includes(role)
    ? role
    : allowedRoles[0] || "";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current || !allowedRoles.includes(effectiveRole)) return;
    busy.current = true;
    setSaving(true);
    setFeedback(null);
    setSent(null);
    setGeneratedToken("");

    try {
      if (mode === "local") {
        const actorRole: AppRole =
          actor?.roleId === 1
            ? "SUPER_ADMIN"
            : actor?.roleId === 2
              ? "ADMIN"
              : "ORGANIZER";
        const token = store.invite(
          email,
          effectiveRole as AppRole,
          actorRole,
        );
        setGeneratedToken(token);
        setEmail("");
        setFeedback({
          kind: "success",
          text: "Undangan berhasil dibuat. Bagikan tautan aktivasi ke penerima.",
        });
        return;
      }

      const result = await userService.invite(
        email.trim().toLowerCase(),
        effectiveRole,
      );
      setSent(result);
      setEmail("");
      setFeedback({
        kind: "success",
        text: "Undangan berhasil dikirim melalui email.",
      });
    } catch (err) {
      setFeedback({
        kind: "error",
        text:
          err instanceof ApiError && err.reqId
            ? `${err.message} (ID: ${err.reqId})`
            : err instanceof Error
              ? err.message
              : "Undangan belum dapat dikirim.",
      });
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <Heading
        eyebrow="Rekrutmen Tim & Mitra"
        title="Undangan Pengguna"
        description="Kirim tautan aktivasi akun baru untuk Admin, Organizer, atau Petugas Gerbang sesuai hak akses Anda."
      />

      <Message feedback={feedback} onClose={() => setFeedback(null)} />

      <section className="space-y-5 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] p-6 shadow-xs sm:p-7">
        <p className="text-sm text-[var(--brown-cocoa)]">
          Pengundang: <strong className="text-[var(--brown-espresso)]">{actor?.name}</strong> ·{" "}
          <span className="font-mono text-xs">{actor?.email}</span>
        </p>

        {sent && (
          <div
            role="status"
            className="space-y-1.5 rounded-2xl border border-[rgba(90,110,76,0.3)] bg-[var(--status-sage-bg)] p-4 text-sm text-[var(--status-sage)]"
          >
            <p className="font-bold">Undangan berhasil dikirim melalui email.</p>
            <p>
              {sent.email} · {sent.role} (berlaku hingga{" "}
              {new Date(sent.expiresAt).toLocaleString("id-ID")})
            </p>
          </div>
        )}

        {generatedToken && (
          <div
            role="status"
            className="space-y-2 rounded-2xl border border-[rgba(90,110,76,0.3)] bg-[var(--status-sage-bg)] p-4 text-sm text-[var(--status-sage)]"
          >
            <p className="font-bold">Tautan Aktivasi Siap Dibagikan:</p>
            <Link
              href={`/accept-invite?token=${generatedToken}`}
              className="block break-all font-mono text-xs underline"
            >
              /accept-invite?token={generatedToken}
            </Link>
          </div>
        )}

        {allowedRoles.length === 0 ? (
          <p role="alert" className="text-sm text-[var(--accent-terracotta)]">
            Peran akun Anda tidak memiliki izin untuk mengundang pengguna baru.
          </p>
        ) : (
          <form onSubmit={submit}>
            <fieldset disabled={saving} className="grid gap-4 sm:grid-cols-3">
              <label className="space-y-1 text-xs font-bold text-[var(--brown-cocoa)] sm:col-span-2">
                <span>Email Penerima</span>
                <input
                  className={inputClass}
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  type="email"
                  required
                  maxLength={100}
                  placeholder="nama@concertgo.id"
                  autoComplete="email"
                />
              </label>
              <label className="space-y-1 text-xs font-bold text-[var(--brown-cocoa)]">
                <span>Peran Penerima</span>
                <select
                  aria-label="Role penerima"
                  className={inputClass}
                  value={effectiveRole}
                  onChange={(event) => setRole(event.target.value)}
                >
                  {allowedRoles.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>
              <div className="sm:col-span-3">
                <Button type="submit" disabled={saving}>
                  {saving ? "Mengirim Undangan..." : "Kirim Undangan"}
                </Button>
              </div>
            </fieldset>
          </form>
        )}
      </section>

      {mode === "local" && ready && (
        <section className="overflow-x-auto rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] shadow-xs">
          <table className="demo-table">
            <thead>
              <tr>
                <th>Email</th>
                <th>Peran</th>
                <th>Status</th>
                <th>Berlaku Hingga</th>
                <th>Tindakan</th>
              </tr>
            </thead>
            <tbody>
              {store.invites.map((inv) => {
                const st = inviteStatus(inv);
                return (
                  <tr key={inv.id}>
                    <td className="font-mono text-xs">{inv.email}</td>
                    <td>
                      <Badge tone="info">{inv.role}</Badge>
                    </td>
                    <td>
                      <Badge
                        tone={
                          st === "accepted"
                            ? "success"
                            : st === "pending"
                              ? "warn"
                              : "danger"
                        }
                      >
                        {st}
                      </Badge>
                    </td>
                    <td className="text-xs text-[var(--brown-mocha)]">
                      {dateTime(inv.expiresAt)}
                    </td>
                    <td>
                      {st === "pending" && (
                        <div className="flex flex-wrap gap-2">
                          <Link
                            href={`/accept-invite?token=${inv.token}`}
                            className="text-xs font-bold text-[var(--accent-terracotta)] underline"
                          >
                            Buka Tautan
                          </Link>
                          <Button
                            tone="secondary"
                            className="!min-h-8 !px-2.5 !text-xs"
                            onClick={() => store.resendInvite(inv.id)}
                          >
                            Kirim Ulang
                          </Button>
                          <Button
                            tone="danger"
                            className="!min-h-8 !px-2.5 !text-xs"
                            onClick={() => store.cancelInvite(inv.id)}
                          >
                            Batalkan
                          </Button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
}
