"use client";

import {
  ArrowLeftRight,
  Clock,
  ExternalLink,
  RefreshCw,
} from "lucide-react";
import { dateTime } from "@/lib/domain/model";
import { Button } from "@/components/ui/PlatformUI";
import { PaymentMethodSwitcher } from "@/components/tickets/PaymentMethodSwitcher";

export function OrderPaymentBox({
  expiresAt,
  isMidtrans,
  isMockProvider = false,
  paymentUrl,
  activeMethod,
  busyAction,
  showMethodSwitcher,
  onToggleMethodSwitcher,
  onSwitchMethod,
  onGenerateMissingLink,
  onMockPay,
  onSyncStatus,
  onCancel,
}: {
  expiresAt: string;
  isMidtrans: boolean;
  isMockProvider?: boolean;
  paymentUrl?: string;
  activeMethod: string;
  busyAction: "" | "pay" | "cancel" | "sync" | "switch";
  showMethodSwitcher: boolean;
  onToggleMethodSwitcher: () => void;
  onSwitchMethod: (nextMethod: string) => void;
  onGenerateMissingLink?: () => void;
  onMockPay?: () => void;
  onSyncStatus: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="space-y-4 rounded-2xl border border-[rgba(184,122,75,0.3)] bg-[var(--bg-cream-secondary)] p-5">
      <p className="flex items-start gap-2 text-xs leading-relaxed text-[var(--brown-cocoa)]">
        <Clock
          size={14}
          className="mt-0.5 shrink-0 text-[var(--accent-terracotta)]"
        />
        <span>
          Selesaikan pembayaran sebelum{" "}
          <strong className="text-[var(--brown-espresso)]">
            {dateTime(expiresAt)}
          </strong>{" "}
          agar reservasi kursi tidak kedaluwarsa.
        </span>
      </p>

      <div className="flex flex-wrap items-center gap-2.5">
        {isMidtrans &&
          (paymentUrl ? (
            <a
              href={paymentUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="demo-button demo-button-primary w-full !px-5 shadow-xs sm:w-auto"
            >
              <span>Bayar via Midtrans</span>
              <ExternalLink size={14} className="shrink-0" />
            </a>
          ) : onGenerateMissingLink ? (
            <Button
              disabled={busyAction !== ""}
              onClick={onGenerateMissingLink}
            >
              {busyAction === "switch"
                ? "Menyiapkan Midtrans..."
                : "Buat Link Bayar Midtrans"}
            </Button>
          ) : null)}

        {isMockProvider && onMockPay && (
          <Button disabled={busyAction !== ""} onClick={onMockPay}>
            {busyAction === "pay"
              ? "Memproses..."
              : "Konfirmasi Pembayaran (Mock)"}
          </Button>
        )}

        <Button
          tone="secondary"
          disabled={busyAction !== ""}
          onClick={onSyncStatus}
        >
          <RefreshCw
            size={14}
            className={busyAction === "sync" ? "animate-spin" : ""}
          />
          Cek Status Pembayaran
        </Button>

        {isMidtrans && (
          <Button
            tone="secondary"
            disabled={busyAction !== ""}
            onClick={onToggleMethodSwitcher}
          >
            <ArrowLeftRight size={14} />
            Ganti Metode
          </Button>
        )}

        <Button tone="danger" disabled={busyAction !== ""} onClick={onCancel}>
          {busyAction === "cancel" ? "Membatalkan..." : "Batalkan Pesanan"}
        </Button>
      </div>

      {isMidtrans && showMethodSwitcher && (
        <PaymentMethodSwitcher
          currentMethod={activeMethod}
          busy={busyAction === "switch"}
          onApply={onSwitchMethod}
          onClose={onToggleMethodSwitcher}
        />
      )}

      {isMidtrans && (
        <div className="space-y-2 border-t border-dashed border-[var(--border-subtle)] pt-3.5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--brown-cocoa)]">
            <span className="text-[10px] font-bold tracking-wider text-[var(--brown-mocha)] uppercase">
              Metode Dipilih:
            </span>
            <span className="rounded-full border border-[rgba(184,122,75,0.35)] bg-[var(--bg-cream-card)] px-3 py-0.5 text-[11px] font-bold text-[var(--brown-espresso)]">
              {activeMethod}
            </span>
          </div>
          <p className="text-[11px] leading-relaxed text-[var(--brown-mocha)]">
            Halaman Midtrans akan langsung membuka metode{" "}
            <strong>{activeMethod}</strong>. Status dicek otomatis setiap 10
            detik hingga pembayaran terverifikasi dan E-Ticket QR terbit.
          </p>
        </div>
      )}
    </div>
  );
}
