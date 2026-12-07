import { authService } from "@/services/auth.service";
import { useUserProfile } from "@/lib/userProfile";
import { useAdminProfile } from "@/lib/adminProfile";
import { getAccessToken } from "@/services/api-client";
import { useSessionState, type SessionMode } from "@/lib/session-state";
import {
  loadLocalSessionUser,
  saveLocalSessionUser,
} from "@/lib/auth-accounts";
import type { User } from "@/types/user.types";

let syncVersion = 0;

/**
 * Menyelaraskan sesi aktif (backend API maupun akun lokal mandiri)
 * ke seluruh halaman, navbar, dompet tiket, dan dashboard.
 */
export function isBackOfficeRole(roleId?: number | null): boolean {
  return roleId === 1 || roleId === 2 || roleId === 3 || roleId === 5;
}

export function applySessionUser(
  user: User | null | undefined,
  mode: Exclude<SessionMode, null> = "backend",
): void {
  if (!user) return;
  syncVersion++;
  if (isBackOfficeRole(user.roleId)) {
    useAdminProfile.getState().applyUser(user);
    useUserProfile.getState().resetSession();
  } else {
    useUserProfile.getState().applyUser(user);
    useAdminProfile.getState().resetSession();
  }
  useSessionState.setState({
    status: "authenticated",
    user,
    error: null,
    mode,
  });
  if (typeof window !== "undefined") {
    localStorage.setItem("concertgo_session_user", user.id);
    if (mode === "local") {
      saveLocalSessionUser(user);
    } else {
      saveLocalSessionUser(null);
    }
  }
}

/** Dimuat saat aplikasi dibuka: cek sesi backend terlebih dahulu, lalu sesi lokal. */
export async function syncSessionProfile(): Promise<void> {
  if (typeof window === "undefined") return;
  const version = ++syncVersion;

  if (!localStorage.getItem("refreshToken") && !getAccessToken()) {
    const localUser = loadLocalSessionUser();
    if (localUser) {
      applySessionUser(localUser, "local");
    } else {
      clearSessionProfile();
    }
    return;
  }

  useSessionState.setState({ status: "loading", error: null });
  try {
    const user = await authService.getMe();
    if (version !== syncVersion) return;
    if (!getAccessToken() && !localStorage.getItem("refreshToken")) return;
    applySessionUser(user, "backend");
  } catch (error) {
    if (version !== syncVersion) return;
    const localUser = loadLocalSessionUser();
    if (localUser) {
      applySessionUser(localUser, "local");
      return;
    }
    if (!getAccessToken() && !localStorage.getItem("refreshToken")) {
      clearSessionProfile();
    } else {
      useSessionState.setState({
        status: "unavailable",
        error:
          error instanceof Error ? error.message : "Sesi belum dapat diperiksa.",
      });
    }
  }
}

/** Menghapus seluruh sesi aktif saat pengguna keluar akun. */
export function clearSessionProfile(): void {
  syncVersion++;
  useUserProfile.getState().resetSession();
  useAdminProfile.getState().resetSession();
  useSessionState.setState({
    status: "guest",
    user: null,
    error: null,
    mode: null,
  });
  if (typeof window !== "undefined") {
    localStorage.removeItem("concertgo_session_user");
    saveLocalSessionUser(null);
  }
}

/** Halaman tujuan default berdasarkan peran pengguna. */
export function landingPathForRole(roleId?: number | null): string {
  switch (roleId) {
    case 1:
    case 2:
      return "/admin/dashboard";
    case 3:
      return "/organizer";
    case 4:
      return "/user/homepage";
    case 5:
      return "/staff/scanner";
    default:
      return "/account-access";
  }
}

export function safeReturnPath(
  value: string | null,
  roleId?: number | null,
): string {
  const fallback = landingPathForRole(roleId);
  if (
    !value?.startsWith("/") ||
    value.startsWith("//") ||
    /[\\\u0000-\u0020]/.test(value)
  )
    return fallback;
  const pathname = value.split(/[?#]/)[0];
  if (roleId === 4 && (pathname === "/user" || pathname.startsWith("/user/")))
    return value;
  if ((roleId === 1 || roleId === 2) && pathname.startsWith("/admin/"))
    return value;
  if (roleId === 3 && pathname === "/organizer") return value;
  if (roleId === 5 && pathname.startsWith("/staff/")) return value;
  return fallback;
}
