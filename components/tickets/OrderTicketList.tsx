"use client";

import { QRCodeSVG } from "qrcode.react";
import { Check, Copy } from "lucide-react";
import { ActionLink, Badge } from "@/components/ui/PlatformUI";

export interface OrderTicketStubItem {
  id: string;
  code: string;
  qrValue: string;
  tierLabel: string;
  holder: string;
  href: string;
  status: "active" | "used" | "revoked";
}

export function OrderTicketList({
  tickets,
  emptyMessage,
  copiedTicketId,
  onCopyQR,
}: {
  tickets: OrderTicketStubItem[];
  emptyMessage: string;
  copiedTicketId: string | null;
  onCopyQR: (ticketId: string, token: string) => void;
}) {
  return (
    <div className="space-y-4 lg:col-span-5">
      <h2 className="font-serif text-xl font-bold text-[var(--brown-espresso)]">
        E-Ticket Pesanan Ini ({tickets.length})
      </h2>
      {tickets.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-cream-secondary)]/70 p-6 text-sm text-[var(--brown-mocha)]">
          {emptyMessage}
        </div>
      ) : (
        tickets.map((ticket) => {
          const isCopied = copiedTicketId === ticket.id;
          return (
            <article key={ticket.id} className="cg-eticket-stub">
              <div className="cg-eticket-main space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge
                    tone={
                      ticket.status === "revoked"
                        ? "danger"
                        : ticket.status === "used"
                          ? "warn"
                          : "success"
                    }
                  >
                    {ticket.status === "revoked"
                      ? "Dicabut"
                      : ticket.status === "used"
                        ? "Sudah Check-In"
                        : "Aktif"}
                  </Badge>
                  <span className="font-mono text-xs font-bold text-[var(--accent-terracotta)]">
                    {ticket.code}
                  </span>
                </div>
                <p className="font-serif text-base font-bold">
                  {ticket.tierLabel}
                </p>
                <p className="text-xs text-[var(--brown-mocha)]">
                  Pemegang: {ticket.holder}
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <ActionLink href={ticket.href} secondary>
                    Buka Tiket
                  </ActionLink>
                  <button
                    type="button"
                    onClick={() => onCopyQR(ticket.id, ticket.qrValue)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[var(--border-strong)] bg-[var(--bg-cream-secondary)] px-3 py-1.5 font-mono text-[11px] font-bold text-[var(--brown-espresso)] hover:bg-[var(--bg-cream-muted)]"
                  >
                    {isCopied ? <Check size={12} /> : <Copy size={12} />}
                    {isCopied ? "QR Token Tersalin" : "Salin QR Token"}
                  </button>
                </div>
              </div>
              <div className="cg-eticket-qr-pane">
                <div className="rounded-lg bg-[var(--bg-cream-primary)] p-2">
                  <QRCodeSVG
                    value={ticket.qrValue}
                    size={78}
                    bgColor="#FAF6F0"
                    fgColor="#2A1C14"
                  />
                </div>
              </div>
            </article>
          );
        })
      )}
    </div>
  );
}
