"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type ImgHTMLAttributes,
  type ReactNode,
} from "react";
import Link from "next/link";
import { ArrowLeft, Check, Inbox, X } from "lucide-react";
import UserNavbar from "@/components/UserNavbar";
import SiteFooter from "@/components/SiteFooter";

export const inputClass = "demo-input";

export function useClock(intervalMs = 15000) {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setTick((t) => t + 1), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);
  return tick;
}

export function useFeedback() {
  const [feedback, setFeedback] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);
  return {
    feedback,
    clear: () => setFeedback(null),
    ok: (text: string) => setFeedback({ kind: "success", text }),
    fail: (error: unknown) =>
      setFeedback({
        kind: "error",
        text: error instanceof Error ? error.message : "Terjadi kesalahan.",
      }),
  };
}

export function EventImage(props: ImgHTMLAttributes<HTMLImageElement>) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      {...props}
      alt={props.alt || ""}
      style={{
        backgroundColor: "var(--bg-cream-secondary)",
        backgroundImage: "url('/image/event-placeholder.svg')",
        backgroundSize: "cover",
        backgroundPosition: "center",
        ...props.style,
      }}
      loading={props.loading || "lazy"}
      decoding="async"
      onError={(event) => {
        const image = event.currentTarget;
        if (image.dataset.fallback !== "true") {
          image.dataset.fallback = "true";
          image.src = "/image/event-placeholder.svg";
        }
      }}
    />
  );
}

export function Button({
  children,
  tone = "primary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  tone?: "primary" | "secondary" | "danger" | "caramel";
}) {
  const toneClass =
    tone === "caramel"
      ? "cg-btn cg-btn-caramel cg-btn-sm"
      : `demo-button demo-button-${tone}`;
  return (
    <button type="button" className={`${toneClass} ${className}`} {...props}>
      {children}
    </button>
  );
}

export function ActionLink({
  href,
  children,
  secondary = false,
}: {
  href: string;
  children: ReactNode;
  secondary?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`demo-button demo-button-${secondary ? "secondary" : "primary"}`}
    >
      {children}
    </Link>
  );
}

export function Heading({
  eyebrow,
  title,
  description,
  action,
  back,
}: {
  eyebrow?: string;
  title: string;
  description: string;
  action?: ReactNode;
  back?: { href: string; label: string };
}) {
  return (
    <header className="space-y-4">
      {back && (
        <Link
          href={back.href}
          className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--brown-mocha)] transition-colors hover:text-[var(--accent-terracotta)]"
        >
          <ArrowLeft size={16} />
          {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0 max-w-2xl space-y-1.5">
          {eyebrow && <p className="cg-section-kicker !mb-1">{eyebrow}</p>}
          <h1 className="font-serif text-3xl font-bold tracking-tight text-[var(--brown-espresso)] sm:text-4xl">
            {title}
          </h1>
          <p className="text-sm leading-relaxed text-[var(--brown-mocha)]">
            {description}
          </p>
        </div>
        {action && (
          <div className="flex flex-wrap items-center gap-2.5">{action}</div>
        )}
      </div>
    </header>
  );
}

export function Badge({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "neutral" | "success" | "warn" | "danger" | "info";
}) {
  const styles = {
    neutral:
      "bg-[var(--bg-cream-secondary)] text-[var(--brown-cocoa)] border-[var(--border-subtle)]",
    success:
      "bg-[var(--status-sage-bg)] text-[var(--status-sage)] border-[rgba(90,110,76,0.25)]",
    warn: "bg-[#F6EBD8] text-[#8A5A2B] border-[rgba(184,122,75,0.3)]",
    danger:
      "bg-[var(--status-low-bg)] text-[var(--accent-terracotta)] border-[rgba(154,85,48,0.28)]",
    info: "bg-[#F3E9DE] text-[var(--brown-espresso)] border-[rgba(42,28,20,0.18)]",
  }[tone];
  return (
    <span
      className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-bold leading-none ${styles}`}
    >
      {children}
    </span>
  );
}

export function Message({
  feedback,
  onClose,
}: {
  feedback: { kind: "success" | "error"; text: string } | null;
  onClose?: () => void;
}) {
  if (!feedback) return null;
  const ok = feedback.kind === "success";
  return (
    <div
      role={ok ? "status" : "alert"}
      aria-live={ok ? "polite" : "assertive"}
      className={`flex items-start justify-between gap-3 rounded-2xl border px-4 py-3 text-sm font-semibold ${
        ok
          ? "border-[rgba(90,110,76,0.3)] bg-[var(--status-sage-bg)] text-[var(--status-sage)]"
          : "border-[rgba(154,85,48,0.3)] bg-[var(--status-low-bg)] text-[var(--accent-terracotta)]"
      }`}
    >
      <span className="flex min-w-0 items-start gap-2">
        {ok && <Check size={16} className="mt-0.5 shrink-0" />}
        <span>{feedback.text}</span>
      </span>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup pesan"
          className="rounded-full p-1 opacity-75 hover:opacity-100"
        >
          <X size={15} />
        </button>
      )}
    </div>
  );
}

export function Empty({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-cream-secondary)]/70 p-10 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--bg-cream-card)] text-[var(--accent-caramel)] shadow-xs">
        <Inbox size={22} />
      </div>
      <h2 className="font-serif text-xl font-bold text-[var(--brown-espresso)]">
        {title}
      </h2>
      <p className="mt-1.5 max-w-md text-sm leading-relaxed text-[var(--brown-mocha)]">
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Loading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
    >
      {[0, 1, 2].map((item) => (
        <div
          key={item}
          className="h-44 animate-pulse rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)]"
        />
      ))}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === ref.current) onClose();
      }}
      className="demo-dialog"
    >
      <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-[var(--border-subtle)] bg-[var(--bg-cream-card)] px-6 py-4">
        <h2
          id={titleId}
          className="font-serif text-xl font-bold text-[var(--brown-espresso)]"
        >
          {title}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup dialog"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-cream-primary)] text-[var(--brown-espresso)] hover:bg-[var(--bg-cream-secondary)]"
        >
          <X size={18} />
        </button>
      </div>
      <div className="p-6">{children}</div>
    </dialog>
  );
}

export function UserShell({
  children,
  showFooter = true,
}: {
  children: ReactNode;
  showFooter?: boolean;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-cream-primary)] text-[var(--brown-espresso)]">
      <UserNavbar />
      <main className="cg-container flex-1 space-y-8 py-8 sm:py-10">
        {children}
      </main>
      {showFooter && <SiteFooter />}
    </div>
  );
}

export function StatCard({
  label,
  value,
  note,
  accent,
}: {
  label: string;
  value: ReactNode;
  note?: string;
  accent?: boolean;
}) {
  return (
    <div
      className={`rounded-2xl border p-5 shadow-xs ${
        accent
          ? "border-[rgba(212,169,119,0.3)] bg-[var(--brown-espresso)] text-[var(--bg-cream-primary)]"
          : "border-[var(--border-subtle)] bg-[var(--bg-cream-card)] text-[var(--brown-espresso)]"
      }`}
    >
      <p
        className={`text-[11px] font-bold uppercase tracking-wider ${
          accent ? "text-[var(--accent-gold)]" : "text-[var(--brown-mocha)]"
        }`}
      >
        {label}
      </p>
      <p className="mt-2 font-serif text-3xl font-bold leading-tight">{value}</p>
      {note && (
        <p
          className={`mt-1 text-xs ${
            accent ? "text-[#FAF6F0]/75" : "text-[var(--brown-mocha)]"
          }`}
        >
          {note}
        </p>
      )}
    </div>
  );
}
