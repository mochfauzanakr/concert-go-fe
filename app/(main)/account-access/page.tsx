"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, ShieldCheck, UserCheck } from "lucide-react";
import { useSessionState } from "@/lib/session-state";
import { clearSessionProfile, landingPathForRole } from "@/lib/session";
import { roleBadge } from "@/lib/userProfile";
import { authService } from "@/services/auth.service";
import { VisitorHeader } from "@/components/layout/VisitorHeader";
import SiteFooter from "@/components/SiteFooter";
import { Badge, Button } from "@/components/ui/PlatformUI";

export default function AccountAccessPage() {
  const router = useRouter();
  const { status, user } = useSessionState();
  const destination = landingPathForRole(user?.roleId);

  async function handleLogout() {
    clearSessionProfile();
    await authService.logout().catch(() => {});
    router.replace("/?auth=login");
  }

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-cream-primary)] text-[var(--brown-espresso)]">
      <VisitorHeader />
      <main className="cg-container flex flex-1 items-center justify-center py-14">
        <section className="w-full max-w-lg space-y-6 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] p-8 text-center shadow-lg">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--brown-espresso)] text-[var(--accent-gold)]">
            {user ? <UserCheck size={26} /> : <ShieldCheck size={26} />}
          </div>

          <div className="space-y-1.5">
            <span className="cg-section-kicker">Gerbang Akses Akun</span>
            <h1 className="font-serif text-3xl font-bold text-[var(--brown-espresso)]">
              Status Akses Akun
            </h1>
            <p role="status" className="text-sm text-[var(--brown-mocha)]">
              {status === "loading"
                ? "Memeriksa sesi aktif Anda..."
                : user
                  ? `Anda masuk sebagai ${user.name} (${user.email}).`
                  : "Silakan masuk terlebih dahulu untuk mengakses area akun Concert-Go."}
            </p>
          </div>

          {user && (
            <div className="flex justify-center">
              <Badge tone="info">Peran: {roleBadge(user.roleId)}</Badge>
            </div>
          )}

          {user && destination === "/account-access" && (
            <p className="rounded-2xl border border-[rgba(154,85,48,0.28)] bg-[var(--status-low-bg)] px-4 py-3 text-xs font-semibold text-[var(--accent-terracotta)]">
              Peran akun belum dikenali. Hubungi administrator Concert-Go untuk
              bantuan lebih lanjut.
            </p>
          )}

          <div className="flex flex-wrap justify-center gap-3 pt-2">
            {user && destination !== "/account-access" && (
              <Link href={destination} className="cg-btn cg-btn-primary cg-btn-sm">
                Buka Workspace Akun →
              </Link>
            )}
            {user ? (
              <Button tone="danger" onClick={() => void handleLogout()}>
                <LogOut size={15} /> Keluar
              </Button>
            ) : (
              <Link href="/?auth=login" className="cg-btn cg-btn-primary cg-btn-sm">
                Masuk ke Akun
              </Link>
            )}
            <Link href="/" className="cg-btn cg-btn-secondary cg-btn-sm">
              Kembali ke Beranda
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
