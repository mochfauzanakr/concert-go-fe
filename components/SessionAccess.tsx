"use client";

import { useEffect, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useSessionState } from "@/lib/session-state";
import { landingPathForRole, syncSessionProfile } from "@/lib/session";

/**
 * Penjaga akses berbasis peran:
 * - Route Front Office (/user/*) yang belum login -> membuka Pop-Up Login di /?auth=login&returnTo=...
 * - Route Back Office (/admin/*, /organizer, /staff/*) yang belum login -> mengarahkan ke /admin/login?returnTo=...
 */
export default function SessionAccess({
  children,
  roles,
}: {
  children: ReactNode;
  roles: number[];
}) {
  const { status, user, error } = useSessionState();
  const pathname = usePathname();
  const router = useRouter();

  const isBackOfficeOnly = !roles.includes(4);

  useEffect(() => {
    if (status === "guest") {
      const target = encodeURIComponent(pathname + window.location.search);
      if (isBackOfficeOnly) {
        router.replace(`/admin/login?returnTo=${target}`);
      } else {
        router.replace(`/?auth=login&returnTo=${target}`);
      }
    }
  }, [status, pathname, router, isBackOfficeOnly]);

  if (status === "loading" || status === "guest") {
    return (
      <main
        className="flex min-h-screen items-center justify-center bg-[var(--bg-cream-primary)] px-6 py-16 text-center"
        role="status"
      >
        <div className="max-w-sm space-y-3 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] p-8 shadow-sm">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-2 border-[var(--border-subtle)] border-t-[var(--accent-caramel)]" />
          <p className="font-serif text-lg font-bold text-[var(--brown-espresso)]">
            Memeriksa Sesi Akun
          </p>
          <p className="text-xs text-[var(--brown-mocha)]">
            Menyiapkan halaman Concert-Go Anda...
          </p>
        </div>
      </main>
    );
  }

  if (status === "unavailable") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[var(--bg-cream-primary)] px-6 py-16 text-center">
        <div className="max-w-md space-y-4 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] p-8 shadow-sm">
          <span className="cg-section-kicker">Koneksi Sesi</span>
          <h1 className="font-serif text-2xl font-bold text-[var(--brown-espresso)]">
            Sesi Belum Dapat Diperiksa
          </h1>
          <p role="alert" className="text-sm text-[var(--brown-mocha)]">
            {error}
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              type="button"
              className="cg-btn cg-btn-primary cg-btn-sm"
              onClick={() => void syncSessionProfile()}
            >
              Coba Lagi
            </button>
            <Link href="/" className="cg-btn cg-btn-secondary cg-btn-sm">
              Kembali ke Beranda
            </Link>
          </div>
        </div>
      </main>
    );
  }

  if (!user?.roleId || !roles.includes(user.roleId)) {
    const homeHref = landingPathForRole(user?.roleId);
    return (
      <main className="flex min-h-screen items-center justify-center bg-[var(--bg-cream-primary)] px-6 py-16 text-center">
        <div className="max-w-md space-y-4 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] p-8 shadow-sm">
          <span className="cg-section-kicker">Hak Akses Workspace</span>
          <h1 className="font-serif text-2xl font-bold text-[var(--brown-espresso)]">
            Akses Halaman Tidak Tersedia
          </h1>
          <p className="text-sm text-[var(--brown-mocha)]">
            Akun Anda ({user?.email}) tidak memiliki izin untuk membuka halaman
            ini.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link href={homeHref} className="cg-btn cg-btn-primary cg-btn-sm">
              Buka Workspace Saya
            </Link>
            <Link
              href={isBackOfficeOnly ? "/admin/login" : "/?auth=login"}
              className="cg-btn cg-btn-secondary cg-btn-sm"
            >
              {isBackOfficeOnly ? "Portal Back Office" : "Ganti Akun"}
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return children;
}
