"use client";

import { CheckCircle2, Clock, ShieldCheck } from "lucide-react";
import { dateTime } from "@/lib/domain/model";
import type { OrderStatus } from "@/lib/domain/types";

export function OrderProgressStepper({
  createdAt,
  status,
  statusText,
  ticketsCount,
}: {
  createdAt: string;
  status: OrderStatus;
  statusText: string;
  ticketsCount: number;
}) {
  return (
    <ol className="grid gap-2.5 border-t border-[#FAF6F0]/15 pt-4 text-xs sm:grid-cols-3">
      <li className="flex items-center gap-2.5 rounded-xl bg-[#FAF6F0]/10 px-3.5 py-2.5 text-[#FAF6F0]">
        <CheckCircle2 size={16} className="shrink-0 text-[#D4A977]" />
        <span>Pesanan Dibuat · {dateTime(createdAt)}</span>
      </li>
      <li
        className={`flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 ${
          status === "paid"
            ? "bg-[#FAF6F0]/10 text-[#FAF6F0]"
            : status === "pending"
              ? "border border-[#D4A977]/45 bg-[#D4A977]/20 font-semibold text-[#FAF6F0]"
              : "bg-[#FAF6F0]/[0.06] text-[#FAF6F0]/65"
        }`}
      >
        <Clock size={16} className="shrink-0 text-[#D4A977]" />
        <span>
          {status === "paid"
            ? "Pembayaran Terverifikasi"
            : status === "pending"
              ? "Menunggu Konfirmasi Bayar"
              : statusText}
        </span>
      </li>
      <li
        className={`flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 ${
          status === "paid"
            ? "border border-[#D4A977]/45 bg-[#D4A977]/20 font-semibold text-[#FAF6F0]"
            : "bg-[#FAF6F0]/[0.06] text-[#FAF6F0]/65"
        }`}
      >
        <ShieldCheck size={16} className="shrink-0 text-[#D4A977]" />
        <span>
          {ticketsCount > 0
            ? `${ticketsCount} E-Ticket QR Terbit`
            : "E-Ticket Terbit Setelah Lunas"}
        </span>
      </li>
    </ol>
  );
}
