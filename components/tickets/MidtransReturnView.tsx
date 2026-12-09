"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Clock, ShieldAlert } from "lucide-react";
import { orderService } from "@/services/order.service";
import { hasBackendSession } from "@/lib/backend-events";
import { isUuid } from "@/types/order.types";
import {
  ActionLink,
  Loading,
  UserShell,
} from "@/components/ui/PlatformUI";

export function MidtransReturnView({
  orderCode,
  transactionStatus,
  statusCode,
}: {
  orderCode?: string;
  transactionStatus?: string;
  statusCode?: string;
}) {
  const router = useRouter();
  const [resolving, setResolving] = useState(true);
  const [fallbackMessage, setFallbackMessage] = useState("");

  useEffect(() => {
    let active = true;

    async function resolveOrder() {
      const code = (orderCode || "").trim();
      const qs = new URLSearchParams();
      if (transactionStatus) qs.set("transaction_status", transactionStatus);
      if (statusCode) qs.set("status_code", statusCode);
      const suffix = qs.toString() ? `?${qs.toString()}` : "";

      if (code && isUuid(code)) {
        router.replace(`/user/orders/${encodeURIComponent(code)}${suffix}`);
        return;
      }

      if (!hasBackendSession()) {
        if (active) {
          setFallbackMessage(
            "Silakan masuk terlebih dahulu untuk melihat status pesanan dan E-Ticket QR Anda.",
          );
          setResolving(false);
        }
        return;
      }

      try {
        const res = await orderService.getMyOrders({ limit: 50 });
        const matched = (Array.isArray(res.data) ? res.data : []).find(
          (o) =>
            o.orderCode.toLowerCase() === code.toLowerCase() || o.id === code,
        );
        if (matched) {
          router.replace(
            `/user/orders/${encodeURIComponent(matched.id)}${suffix}`,
          );
          return;
        }
        if (active) {
          setFallbackMessage(
            code
              ? `Pesanan ${code} tidak ditemukan di akun Anda saat ini. Silakan periksa daftar Pesanan Saya.`
              : "Kembali dari Midtrans berhasil. Periksa status terbaru di halaman Pesanan Saya.",
          );
          setResolving(false);
        }
      } catch {
        if (active) {
          setFallbackMessage(
            "Tidak dapat memuat detail pesanan saat ini. Anda tetap dapat memeriksa status terbaru di halaman Pesanan Saya.",
          );
          setResolving(false);
        }
      }
    }

    void resolveOrder();
    return () => {
      active = false;
    };
  }, [orderCode, transactionStatus, statusCode, router]);

  if (resolving) {
    return (
      <UserShell>
        <div className="mx-auto max-w-xl py-12 text-center">
          <Loading />
          <p className="mt-4 text-sm text-[var(--brown-mocha)]">
            Menyinkronkan status pembayaran Midtrans Anda...
          </p>
        </div>
      </UserShell>
    );
  }

  const normalized = (transactionStatus || "").toLowerCase();
  const isSuccess = normalized === "settlement" || normalized === "capture";
  const isFailed =
    normalized === "deny" ||
    normalized === "cancel" ||
    normalized === "expire" ||
    normalized === "failure";

  return (
    <UserShell>
      <div className="mx-auto max-w-xl rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] p-8 text-center shadow-sm">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--bg-cream-secondary)]">
          {isSuccess ? (
            <CheckCircle2 size={28} className="text-[var(--status-sage)]" />
          ) : isFailed ? (
            <ShieldAlert size={28} className="text-[var(--accent-terracotta)]" />
          ) : (
            <Clock size={28} className="text-[var(--accent-caramel)]" />
          )}
        </div>
        <h1 className="font-serif text-2xl font-bold text-[var(--brown-espresso)]">
          {isSuccess
            ? "Pembayaran Midtrans Diterima"
            : isFailed
              ? "Pembayaran Tidak Diselesaikan"
              : "Status Pembayaran Midtrans"}
        </h1>
        {orderCode && (
          <p className="mt-2 font-mono text-xs font-bold text-[var(--accent-terracotta)]">
            Order: {orderCode}
            {transactionStatus ? ` · ${transactionStatus.toUpperCase()}` : ""}
          </p>
        )}
        <p className="mt-3 text-sm text-[var(--brown-cocoa)]">
          {fallbackMessage}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <ActionLink href="/user/orders">Buka Pesanan Saya</ActionLink>
          <ActionLink href="/user/tickets" secondary>
            Dompet E-Ticket
          </ActionLink>
        </div>
      </div>
    </UserShell>
  );
}
