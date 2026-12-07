"use client";

import type { FormEvent } from "react";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { CheckCircle2 } from "lucide-react";
import { authService } from "@/services/auth.service";
import { ApiError } from "@/services/api-client";
import { applySessionUser, safeReturnPath } from "@/lib/session";
import {
  authenticateLocalAccount,
  registerLocalAccount,
} from "@/lib/auth-accounts";
import { passwordError } from "@/lib/password-validation";

const GOOGLE_PRESET_ACCOUNTS = [
  {
    fullName: "Nadia Kusuma",
    email: "nadia.kusuma@gmail.com",
    initials: "NK",
  },
  {
    fullName: "Raka Pratama",
    email: "raka.arsitek@gmail.com",
    initials: "RP",
  },
];

export function getInitials(name: string): string {
  return (
    String(name || "CG")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || "")
      .join("") || "CG"
  );
}

function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.5c-.24 1.26-.96 2.33-2.04 3.05l3.3 2.56c1.92-1.77 3.03-4.38 3.03-7.49 0-.72-.06-1.41-.19-2.02H12Z"
      />
      <path
        fill="#4285F4"
        d="M12 22c2.75 0 5.06-.91 6.75-2.47l-3.3-2.56c-.91.61-2.08.98-3.45.98-2.65 0-4.9-1.79-5.7-4.2H2.89v2.64A10 10 0 0 0 12 22Z"
      />
      <path
        fill="#FBBC05"
        d="M6.3 13.75A5.98 5.98 0 0 1 6 12c0-.61.11-1.21.3-1.75V7.61H2.89A10 10 0 0 0 2 12c0 1.61.39 3.14 1.08 4.39l3.22-2.64Z"
      />
      <path
        fill="#34A853"
        d="M12 6.05c1.5 0 2.84.52 3.9 1.53l2.92-2.92C17.05 3.02 14.75 2 12 2A10 10 0 0 0 2.89 7.61l3.41 2.64c.8-2.41 3.05-4.2 5.7-4.2Z"
      />
    </svg>
  );
}

/**
 * Pop-up autentikasi khusus Front Office (Penonton / Customer).
 * Untuk akses Back Office (Admin, Organizer, Staff Gate), gunakan halaman /admin/login.
 */
export function AuthPopupModal({
  open,
  initialTab = "login",
  returnTo,
  onClose,
  onToast,
}: {
  open: boolean;
  initialTab?: "login" | "register";
  returnTo?: string | null;
  onClose: () => void;
  onToast: (msg: string) => void;
}) {
  const router = useRouter();
  const [view, setView] = useState<
    "login" | "register" | "google" | "otp" | "success"
  >(initialTab);
  const [successName, setSuccessName] = useState("");
  const successTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const [loginEmail, setLoginEmail] = useState("nadia@concertgo.id");
  const [loginPassword, setLoginPassword] = useState("coklat123");
  const [showLoginPass, setShowLoginPass] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regWhatsapp, setRegWhatsapp] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [showRegPass, setShowRegPass] = useState(false);
  const [agreedTerms, setAgreedTerms] = useState(false);

  const [otpCode, setOtpCode] = useState("");
  const [customGoogleName, setCustomGoogleName] = useState("");
  const [customGoogleEmail, setCustomGoogleEmail] = useState("");

  useEffect(() => {
    if (open) {
      setView(initialTab);
      setErrorMsg("");
      setAgreedTerms(false);
      setSuccessName("");
    }
    return () => {
      if (successTimerRef.current) {
        clearTimeout(successTimerRef.current);
        successTimerRef.current = null;
      }
    };
  }, [open, initialTab]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  function finishFrontOfficeAuth(name: string, roleId?: number | null) {
    setSuccessName(name);
    setView("success");
    if (successTimerRef.current) clearTimeout(successTimerRef.current);
    successTimerRef.current = setTimeout(() => {
      successTimerRef.current = null;
      onClose();
      onToast(`Selamat datang, ${name}!`);
      if (returnTo && returnTo.startsWith("/user")) {
        router.push(safeReturnPath(returnTo, roleId || 4));
      }
    }, 850);
  }

  function isBackendOfflineError(err: unknown): boolean {
    if (err instanceof ApiError) {
      return [0, 502, 503, 504].includes(err.status);
    }
    return err instanceof TypeError;
  }

  async function handleGoogleTrigger() {
    setErrorMsg("");
    if (view === "register" && !agreedTerms) {
      setErrorMsg(
        "Harap centang persetujuan Syarat & Privasi Concert-Go terlebih dahulu.",
      );
      return;
    }
    setLoading(true);
    try {
      const probe = await fetch("/api/connection", { cache: "no-store" });
      if (probe.ok) {
        if (returnTo) sessionStorage.setItem("concertgo_auth_return", returnTo);
        authService.googleLogin();
        return;
      }
    } catch {
      // Standalone mode fallback
    } finally {
      setLoading(false);
    }
    setView("google");
  }

  async function handleLoginSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    const cleanEmail = loginEmail.trim().toLowerCase();
    if (!cleanEmail || loginPassword.length < 4) {
      setErrorMsg("Masukkan alamat email dan kata sandi yang valid.");
      return;
    }

    setLoading(true);
    try {
      const session = await authService.login({
        email: cleanEmail,
        password: loginPassword,
      });
      if (session.user.roleId && session.user.roleId !== 4) {
        await authService.logout().catch(() => {});
        setErrorMsg(
          "Akun tim operasional (Admin/Organizer/Staff) silakan masuk lewat halaman /admin/login.",
        );
        setLoading(false);
        return;
      }
      applySessionUser(session.user, "backend");
      finishFrontOfficeAuth(session.user.name, session.user.roleId);
    } catch (err: unknown) {
      if (!isBackendOfflineError(err)) {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : "Email atau kata sandi tidak sesuai.",
        );
        setLoading(false);
        return;
      }

      const result = authenticateLocalAccount(cleanEmail, loginPassword);
      if ("error" in result) {
        setErrorMsg(result.error);
        setLoading(false);
        return;
      }
      if (result.user.roleId && result.user.roleId !== 4) {
        setErrorMsg(
          "Akun tim operasional (Admin/Organizer/Staff) silakan masuk lewat halaman khusus /admin/login.",
        );
        setLoading(false);
        return;
      }
      applySessionUser(result.user, "local");
      finishFrontOfficeAuth(result.user.name, result.user.roleId);
    } finally {
      setLoading(false);
    }
  }

  async function handleRegisterSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    const cleanName = regName.trim();
    const cleanEmail = regEmail.trim().toLowerCase();
    const cleanWa = regWhatsapp.trim();

    if (cleanName.length < 2) {
      setErrorMsg("Nama lengkap minimal 2 karakter.");
      return;
    }
    if (!cleanEmail.includes("@") || !/\.[a-zA-Z]{2,6}$/.test(cleanEmail)) {
      setErrorMsg(
        "Format alamat email belum valid (gunakan domain seperti .com atau .co.id).",
      );
      return;
    }
    const pwErr = passwordError(regPassword);
    if (pwErr) {
      setErrorMsg(pwErr);
      return;
    }
    if (!agreedTerms) {
      setErrorMsg("Harap setujui Syarat & Privasi Concert-Go.");
      return;
    }

    setLoading(true);
    try {
      await authService.register({
        name: cleanName,
        email: cleanEmail,
        password: regPassword,
      });
      setView("otp");
      onToast(`Kode OTP verifikasi telah dikirim ke ${cleanEmail}.`);
    } catch (err: unknown) {
      if (!isBackendOfflineError(err)) {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : "Pendaftaran belum berhasil. Periksa kembali data Anda.",
        );
        setLoading(false);
        return;
      }

      const result = registerLocalAccount({
        name: cleanName,
        email: cleanEmail,
        whatsapp: cleanWa,
        password: regPassword,
      });
      if ("error" in result) {
        setErrorMsg(result.error);
        setLoading(false);
        return;
      }
      applySessionUser(result.user, "local");
      finishFrontOfficeAuth(result.user.name, result.user.roleId);
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtpSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    setLoading(true);
    try {
      const session = await authService.verifyEmail(
        regEmail.trim().toLowerCase(),
        otpCode.trim(),
      );
      applySessionUser(session.user, "backend");
      finishFrontOfficeAuth(session.user.name, session.user.roleId);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Kode OTP tidak sesuai.",
      );
    } finally {
      setLoading(false);
    }
  }

  function handleForgotPassword() {
    onClose();
    router.push("/reset-password");
  }

  return (
    <div
      className="cg-modal-backdrop cg-modal-backdrop-auth"
      role="dialog"
      aria-modal="true"
      aria-labelledby="authPopupTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="cg-modal-shell cg-modal-auth">
        <button
          type="button"
          className="cg-modal-close"
          onClick={onClose}
          aria-label="Tutup jendela akun"
        >
          ✕
        </button>

        {view === "google" ? (
          <div>
            <div style={{ marginBottom: "1.1rem", paddingRight: "2.2rem" }}>
              <span className="cg-section-kicker">Otentikasi Google</span>
              <h2
                id="authPopupTitle"
                style={{
                  margin: "0.15rem 0 0.35rem",
                  fontFamily: "var(--font-serif)",
                  fontSize: "1.6rem",
                  fontWeight: 700,
                }}
              >
                Pilih Akun Google
              </h2>
              <p
                style={{
                  margin: 0,
                  fontSize: "0.87rem",
                  color: "var(--brown-mocha)",
                }}
              >
                Lanjutkan ke <strong>Concert-Go Indonesia</strong> dengan satu
                klik.
              </p>
            </div>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "0.6rem",
                margin: "1rem 0",
              }}
            >
              {GOOGLE_PRESET_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => {
                    applySessionUser(
                      {
                        id: `usr-${acc.email.split("@")[0]}`,
                        name: acc.fullName,
                        email: acc.email,
                        roleId: 4,
                        createdAt: new Date().toISOString(),
                      },
                      "local",
                    );
                    finishFrontOfficeAuth(acc.fullName, 4);
                  }}
                  style={{
                    width: "100%",
                    display: "flex",
                    alignItems: "center",
                    gap: "0.8rem",
                    padding: "0.75rem 0.9rem",
                    borderRadius: "12px",
                    border: "1.5px solid var(--border-subtle)",
                    background: "#FFFFFF",
                    textAlign: "left",
                    cursor: "pointer",
                  }}
                >
                  <span
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: "50%",
                      background: "var(--brown-espresso)",
                      color: "var(--accent-gold)",
                      display: "grid",
                      placeItems: "center",
                      fontWeight: 700,
                      fontSize: "0.84rem",
                      flexShrink: 0,
                    }}
                  >
                    {acc.initials}
                  </span>
                  <span>
                    <strong style={{ display: "block", fontSize: "0.88rem" }}>
                      {acc.fullName}
                    </strong>
                    <small
                      style={{
                        color: "var(--brown-mocha)",
                        fontSize: "0.78rem",
                      }}
                    >
                      {acc.email}
                    </small>
                  </span>
                  <span style={{ marginLeft: "auto" }}>
                    <GoogleMark />
                  </span>
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                applySessionUser(
                  {
                    id: `usr-${Date.now()}`,
                    name: customGoogleName.trim(),
                    email: customGoogleEmail.trim().toLowerCase(),
                    roleId: 4,
                    createdAt: new Date().toISOString(),
                  },
                  "local",
                );
                finishFrontOfficeAuth(customGoogleName.trim(), 4);
              }}
              style={{ marginTop: "1rem" }}
            >
              <div style={{ marginBottom: "0.75rem" }}>
                <label
                  htmlFor="customGoogleName"
                  style={{
                    display: "block",
                    fontSize: "0.8rem",
                    fontWeight: 600,
                    color: "var(--brown-cocoa)",
                    marginBottom: "0.3rem",
                  }}
                >
                  Nama Akun Google
                </label>
                <input
                  id="customGoogleName"
                  type="text"
                  required
                  value={customGoogleName}
                  onChange={(e) => setCustomGoogleName(e.target.value)}
                  placeholder="Contoh: Budi Santoso"
                  className="demo-input"
                />
              </div>
              <div style={{ marginBottom: "0.95rem" }}>
                <label
                  htmlFor="customGoogleEmail"
                  style={{
                    display: "block",
                    fontSize: "0.8rem",
                    fontWeight: 600,
                    color: "var(--brown-cocoa)",
                    marginBottom: "0.3rem",
                  }}
                >
                  Alamat Gmail
                </label>
                <input
                  id="customGoogleEmail"
                  type="email"
                  required
                  value={customGoogleEmail}
                  onChange={(e) => setCustomGoogleEmail(e.target.value)}
                  placeholder="nama@gmail.com"
                  className="demo-input"
                />
              </div>
              <button
                type="submit"
                className="cg-btn cg-btn-primary cg-btn-lg"
                style={{ width: "100%" }}
              >
                Masuk dengan Akun Google Ini
              </button>
            </form>

            <div
              style={{
                marginTop: "1rem",
                paddingTop: "0.85rem",
                borderTop: "1px dashed var(--border-subtle)",
                textAlign: "center",
              }}
            >
              <button
                type="button"
                onClick={() => setView("login")}
                style={{
                  border: "none",
                  background: "none",
                  color: "var(--accent-terracotta)",
                  fontWeight: 700,
                  fontSize: "0.82rem",
                  cursor: "pointer",
                  textDecoration: "underline",
                }}
              >
                ← Kembali ke Masuk / Daftar Email
              </button>
            </div>
          </div>
        ) : view === "otp" ? (
          <form onSubmit={handleVerifyOtpSubmit}>
            <div style={{ marginBottom: "1.1rem", paddingRight: "2.2rem" }}>
              <span className="cg-section-kicker">Verifikasi Email</span>
              <h2
                id="authPopupTitle"
                style={{
                  margin: "0.15rem 0 0.35rem",
                  fontFamily: "var(--font-serif)",
                  fontSize: "1.6rem",
                  fontWeight: 700,
                }}
              >
                Masukkan Kode OTP
              </h2>
              <p
                style={{
                  margin: 0,
                  fontSize: "0.86rem",
                  color: "var(--brown-mocha)",
                }}
              >
                Kami mengirimkan 6 digit kode ke <strong>{regEmail}</strong>.
              </p>
            </div>

            {errorMsg && (
              <div
                role="alert"
                style={{
                  background: "var(--status-low-bg)",
                  color: "var(--accent-terracotta)",
                  border: "1px solid rgba(154,85,48,0.28)",
                  borderRadius: "10px",
                  padding: "0.55rem 0.8rem",
                  fontSize: "0.8rem",
                  fontWeight: 600,
                  marginBottom: "0.85rem",
                }}
              >
                {errorMsg}
              </div>
            )}

            <div style={{ marginBottom: "1rem" }}>
              <label
                htmlFor="popupOtpInput"
                style={{
                  display: "block",
                  fontSize: "0.8rem",
                  fontWeight: 600,
                  color: "var(--brown-cocoa)",
                  marginBottom: "0.3rem",
                }}
              >
                Kode OTP (6 Digit)
              </label>
              <input
                id="popupOtpInput"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                required
                value={otpCode}
                onChange={(e) =>
                  setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                }
                placeholder="123456"
                className="demo-input"
                style={{
                  fontFamily: "var(--font-code)",
                  letterSpacing: "0.25em",
                  textAlign: "center",
                  fontSize: "1.1rem",
                }}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="cg-btn cg-btn-primary cg-btn-lg"
              style={{ width: "100%" }}
            >
              {loading ? "Memverifikasi..." : "Verifikasi & Masuk"}
            </button>
          </form>
        ) : view === "success" ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            style={{
              textAlign: "center",
              padding: "2rem 1rem 1.5rem",
            }}
          >
            <motion.div
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 280, damping: 20 }}
              style={{
                width: 64,
                height: 64,
                borderRadius: "9999px",
                margin: "0 auto 1rem",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background: "var(--status-sage-bg)",
                color: "var(--status-sage)",
              }}
            >
              <CheckCircle2 size={34} />
            </motion.div>
            <span className="cg-section-kicker">Autentikasi Berhasil</span>
            <h2
              id="authPopupTitle"
              style={{
                margin: "0.25rem 0 0.4rem",
                fontFamily: "var(--font-serif)",
                fontSize: "1.6rem",
                fontWeight: 700,
              }}
            >
              Selamat Datang, {successName || "Penonton"}!
            </h2>
            <p
              style={{
                margin: "0 auto 1.25rem",
                maxWidth: 300,
                fontSize: "0.86rem",
                color: "var(--brown-mocha)",
              }}
            >
              Sesi Anda sudah aktif. Sedang menyiapkan halaman Concert-Go...
            </p>
            <div
              style={{
                height: 4,
                width: "100%",
                maxWidth: 220,
                margin: "0 auto",
                borderRadius: 9999,
                overflow: "hidden",
                background: "var(--bg-cream-secondary)",
              }}
            >
              <motion.div
                initial={{ width: "0%" }}
                animate={{ width: "100%" }}
                transition={{ duration: 0.8, ease: "easeInOut" }}
                style={{
                  height: "100%",
                  background: "var(--accent-caramel)",
                  borderRadius: 9999,
                }}
              />
            </div>
          </motion.div>
        ) : (
          <div>
            <div style={{ marginBottom: "1.15rem", paddingRight: "2.2rem" }}>
              <span className="cg-section-kicker">Akun Concert-Go</span>
              <h2
                id="authPopupTitle"
                style={{
                  margin: "0.15rem 0 0.35rem",
                  fontFamily: "var(--font-serif)",
                  fontSize: "1.65rem",
                  fontWeight: 700,
                }}
              >
                {view === "login"
                  ? "Selamat Datang Kembali"
                  : "Daftar Akun Baru"}
              </h2>
              <p
                style={{
                  margin: 0,
                  fontSize: "0.87rem",
                  color: "var(--brown-mocha)",
                }}
              >
                {view === "login"
                  ? "Masuk untuk mengakses E-Ticket, wishlist, dan riwayat pesanan konser Anda."
                  : "Buat akun penonton gratis menggunakan email atau Google dalam hitungan detik."}
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Pilih Masuk atau Daftar"
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                padding: "0.28rem",
                background: "var(--bg-cream-muted)",
                borderRadius: "9999px",
                marginBottom: "1.1rem",
              }}
            >
              <button
                type="button"
                role="tab"
                aria-selected={view === "login"}
                onClick={() => {
                  setView("login");
                  setErrorMsg("");
                }}
                style={{
                  padding: "0.55rem 0.9rem",
                  border: "none",
                  borderRadius: "9999px",
                  background:
                    view === "login" ? "var(--brown-espresso)" : "transparent",
                  color:
                    view === "login"
                      ? "var(--bg-cream-primary)"
                      : "var(--brown-cocoa)",
                  fontSize: "0.86rem",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Masuk
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={view === "register"}
                onClick={() => {
                  setView("register");
                  setErrorMsg("");
                }}
                style={{
                  padding: "0.55rem 0.9rem",
                  border: "none",
                  borderRadius: "9999px",
                  background:
                    view === "register"
                      ? "var(--brown-espresso)"
                      : "transparent",
                  color:
                    view === "register"
                      ? "var(--bg-cream-primary)"
                      : "var(--brown-cocoa)",
                  fontSize: "0.86rem",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Daftar
              </button>
            </div>

            <button
              type="button"
              disabled={loading || (view === "register" && !agreedTerms)}
              onClick={handleGoogleTrigger}
              style={{
                width: "100%",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "0.65rem",
                padding: "0.72rem 1rem",
                borderRadius: "12px",
                border: "1.5px solid var(--border-strong)",
                background: "#FFFFFF",
                color: "var(--brown-espresso)",
                fontSize: "0.9rem",
                fontWeight: 700,
                opacity: view === "register" && !agreedTerms ? 0.55 : 1,
                cursor:
                  loading || (view === "register" && !agreedTerms)
                    ? "not-allowed"
                    : "pointer",
              }}
            >
              <GoogleMark />
              <span>
                {view === "login"
                  ? "Masuk dengan Google"
                  : "Daftar dengan Google"}
              </span>
            </button>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.75rem",
                margin: "1rem 0",
                color: "var(--brown-mocha)",
                fontSize: "0.74rem",
                textTransform: "uppercase",
                letterSpacing: "0.06em",
              }}
            >
              <span
                style={{ flex: 1, height: 1, background: "var(--border-subtle)" }}
              />
              <span>atau gunakan email</span>
              <span
                style={{ flex: 1, height: 1, background: "var(--border-subtle)" }}
              />
            </div>

            {errorMsg && (
              <div
                role="alert"
                style={{
                  background: "var(--status-low-bg)",
                  color: "var(--accent-terracotta)",
                  border: "1px solid rgba(154,85,48,0.28)",
                  borderRadius: "10px",
                  padding: "0.55rem 0.8rem",
                  fontSize: "0.8rem",
                  fontWeight: 600,
                  marginBottom: "0.85rem",
                }}
              >
                {errorMsg}
              </div>
            )}

            {view === "login" ? (
              <form onSubmit={handleLoginSubmit}>
                <div style={{ marginBottom: "0.75rem" }}>
                  <label
                    htmlFor="popupLoginEmail"
                    style={{
                      display: "block",
                      fontSize: "0.8rem",
                      fontWeight: 600,
                      color: "var(--brown-cocoa)",
                      marginBottom: "0.3rem",
                    }}
                  >
                    Alamat Email
                  </label>
                  <input
                    id="popupLoginEmail"
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="nama@email.com"
                    className="demo-input"
                  />
                </div>

                <div style={{ marginBottom: "0.65rem" }}>
                  <label
                    htmlFor="popupLoginPassword"
                    style={{
                      display: "block",
                      fontSize: "0.8rem",
                      fontWeight: 600,
                      color: "var(--brown-cocoa)",
                      marginBottom: "0.3rem",
                    }}
                  >
                    Kata Sandi
                  </label>
                  <div style={{ position: "relative" }}>
                    <input
                      id="popupLoginPassword"
                      type={showLoginPass ? "text" : "password"}
                      required
                      minLength={4}
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="Masukkan kata sandi"
                      className="demo-input"
                      style={{ paddingRight: "4.4rem" }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPass((v) => !v)}
                      style={{
                        position: "absolute",
                        right: "0.6rem",
                        top: "50%",
                        transform: "translateY(-50%)",
                        border: "none",
                        background: "var(--bg-cream-secondary)",
                        color: "var(--brown-cocoa)",
                        fontSize: "0.73rem",
                        fontWeight: 700,
                        padding: "0.25rem 0.55rem",
                        borderRadius: "6px",
                        cursor: "pointer",
                      }}
                    >
                      {showLoginPass ? "Tutup" : "Lihat"}
                    </button>
                  </div>
                </div>

                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    margin: "0.35rem 0 1rem",
                    fontSize: "0.8rem",
                  }}
                >
                  <label
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "0.45rem",
                      color: "var(--brown-cocoa)",
                      cursor: "pointer",
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      style={{ accentColor: "var(--brown-espresso)" }}
                    />
                    <span>Ingat saya</span>
                  </label>
                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    style={{
                      border: "none",
                      background: "none",
                      padding: 0,
                      color: "var(--accent-terracotta)",
                      fontWeight: 700,
                      fontSize: "0.8rem",
                      cursor: "pointer",
                      textDecoration: "underline",
                    }}
                  >
                    Lupa kata sandi?
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="cg-btn cg-btn-primary cg-btn-lg"
                  style={{ width: "100%" }}
                >
                  {loading ? "Memproses..." : "Masuk dengan Email"}
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegisterSubmit}>
                <div style={{ marginBottom: "0.75rem" }}>
                  <label
                    htmlFor="popupRegName"
                    style={{
                      display: "block",
                      fontSize: "0.8rem",
                      fontWeight: 600,
                      color: "var(--brown-cocoa)",
                      marginBottom: "0.3rem",
                    }}
                  >
                    Nama Lengkap (sesuai KTP)
                  </label>
                  <input
                    id="popupRegName"
                    type="text"
                    required
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="Contoh: Dimas Prakoso"
                    className="demo-input"
                  />
                </div>

                <div style={{ marginBottom: "0.75rem" }}>
                  <label
                    htmlFor="popupRegEmail"
                    style={{
                      display: "block",
                      fontSize: "0.8rem",
                      fontWeight: 600,
                      color: "var(--brown-cocoa)",
                      marginBottom: "0.3rem",
                    }}
                  >
                    Alamat Email
                  </label>
                  <input
                    id="popupRegEmail"
                    type="email"
                    required
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="dimas@email.com"
                    className="demo-input"
                  />
                </div>

                <div style={{ marginBottom: "0.75rem" }}>
                  <label
                    htmlFor="popupRegWhatsapp"
                    style={{
                      display: "block",
                      fontSize: "0.8rem",
                      fontWeight: 600,
                      color: "var(--brown-cocoa)",
                      marginBottom: "0.3rem",
                    }}
                  >
                    Nomor WhatsApp
                  </label>
                  <input
                    id="popupRegWhatsapp"
                    type="tel"
                    required
                    value={regWhatsapp}
                    onChange={(e) => setRegWhatsapp(e.target.value)}
                    placeholder="0812xxxxxxxx"
                    className="demo-input"
                  />
                </div>

                <div style={{ marginBottom: "0.75rem" }}>
                  <label
                    htmlFor="popupRegPassword"
                    style={{
                      display: "block",
                      fontSize: "0.8rem",
                      fontWeight: 600,
                      color: "var(--brown-cocoa)",
                      marginBottom: "0.3rem",
                    }}
                  >
                    Buat Kata Sandi (min. 8 karakter + simbol)
                  </label>
                  <div style={{ position: "relative" }}>
                    <input
                      id="popupRegPassword"
                      type={showRegPass ? "text" : "password"}
                      required
                      minLength={8}
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      placeholder="Contoh: Amane0978!"
                      className="demo-input"
                      style={{ paddingRight: "4.4rem" }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowRegPass((v) => !v)}
                      style={{
                        position: "absolute",
                        right: "0.6rem",
                        top: "50%",
                        transform: "translateY(-50%)",
                        border: "none",
                        background: "var(--bg-cream-secondary)",
                        color: "var(--brown-cocoa)",
                        fontSize: "0.73rem",
                        fontWeight: 700,
                        padding: "0.25rem 0.55rem",
                        borderRadius: "6px",
                        cursor: "pointer",
                      }}
                    >
                      {showRegPass ? "Tutup" : "Lihat"}
                    </button>
                  </div>
                  <div
                    style={{
                      marginTop: "0.4rem",
                      display: "flex",
                      flexWrap: "wrap",
                      gap: "0.35rem 0.6rem",
                      fontSize: "0.72rem",
                      color: "var(--brown-mocha)",
                    }}
                  >
                    {[
                      { ok: regPassword.length >= 8, label: "Min. 8 karakter" },
                      { ok: /[A-Z]/.test(regPassword), label: "Huruf besar" },
                      { ok: /[a-z]/.test(regPassword), label: "Huruf kecil" },
                      { ok: /[0-9]/.test(regPassword), label: "Angka" },
                      {
                        ok: /[!@#$%^&*(),.?":{}|<>]/.test(regPassword),
                        label: "Simbol (!@#)",
                      },
                    ].map((rule) => (
                      <span
                        key={rule.label}
                        style={{
                          color: rule.ok
                            ? "var(--status-sage)"
                            : "var(--brown-mocha)",
                          fontWeight: rule.ok ? 700 : 500,
                        }}
                      >
                        {rule.ok ? "✓" : "•"} {rule.label}
                      </span>
                    ))}
                  </div>
                </div>

                <div style={{ margin: "0.35rem 0 1rem", fontSize: "0.8rem" }}>
                  <label
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "0.45rem",
                      color: "var(--brown-cocoa)",
                      cursor: "pointer",
                    }}
                  >
                    <input
                      type="checkbox"
                      required
                      checked={agreedTerms}
                      onChange={(e) => {
                        setAgreedTerms(e.target.checked);
                        if (e.target.checked) setErrorMsg("");
                      }}
                      style={{ accentColor: "var(--brown-espresso)" }}
                    />
                    <span>
                      Saya setuju dengan Syarat &amp; Privasi Concert-Go
                    </span>
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={loading || !agreedTerms}
                  className="cg-btn cg-btn-caramel cg-btn-lg"
                  style={{
                    width: "100%",
                    opacity: !agreedTerms ? 0.55 : 1,
                    cursor:
                      loading || !agreedTerms ? "not-allowed" : "pointer",
                  }}
                >
                  {loading ? "Mendaftarkan..." : "Daftar Akun Baru"}
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
