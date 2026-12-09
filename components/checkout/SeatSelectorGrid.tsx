"use client";

export interface SeatGridItem {
  id: string;
  label: string;
  status: string;
}

export function SeatSelectorGrid({
  seats,
  selectedIds,
  maxSelect,
  loading = false,
  emptyMessage = "Belum ada kursi tersedia untuk kategori ini.",
  showStageBar = false,
  selectedSummaryLabels,
  onToggle,
}: {
  seats: SeatGridItem[];
  selectedIds: string[];
  maxSelect: number;
  loading?: boolean;
  emptyMessage?: string;
  showStageBar?: boolean;
  selectedSummaryLabels?: string[];
  onToggle: (seatId: string) => void;
}) {
  const availableCount = seats.filter(
    (s) => (s.status || "").toUpperCase() === "AVAILABLE",
  ).length;

  return (
    <div className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-cream-secondary)]/60 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-bold text-[var(--brown-espresso)]">
          Pilih Kursi (dipilih: {selectedIds.length}/{maxSelect})
        </span>
        <span className="text-[var(--brown-mocha)]">
          Tersedia: {availableCount} kursi
        </span>
      </div>

      {showStageBar && (
        <div className="rounded-lg bg-[var(--brown-espresso)] py-1.5 text-center font-mono text-[10px] font-bold tracking-[0.16em] text-[var(--accent-gold)]">
          PANGGUNG UTAMA • LIVE STAGE
        </div>
      )}

      {loading ? (
        <p className="text-xs text-[var(--brown-mocha)]">
          Memuat denah kursi dari server...
        </p>
      ) : seats.length === 0 ? (
        <p className="text-xs text-[var(--accent-terracotta)]">{emptyMessage}</p>
      ) : (
        <div className="grid grid-cols-5 gap-1.5 sm:flex sm:flex-wrap sm:gap-2">
          {seats.map((seat) => {
            const isSelected = selectedIds.includes(seat.id);
            const isAvailable = (seat.status || "").toUpperCase() === "AVAILABLE";
            return (
              <button
                key={seat.id}
                type="button"
                disabled={!isAvailable}
                onClick={() => onToggle(seat.id)}
                className={`rounded-xl border px-1.5 py-2 text-center font-mono text-xs font-bold transition sm:px-3 ${
                  isSelected
                    ? "border-[var(--brown-espresso)] bg-[var(--brown-espresso)] text-[var(--accent-gold)]"
                    : isAvailable
                      ? "cursor-pointer border-[var(--border-strong)] bg-[var(--bg-cream-card)] text-[var(--brown-espresso)] hover:border-[var(--accent-caramel)]"
                      : "cursor-not-allowed border-dashed border-[var(--border-subtle)] bg-[var(--bg-cream-muted)] text-[var(--brown-mocha)]/60 line-through"
                }`}
              >
                {seat.label}
              </button>
            );
          })}
        </div>
      )}

      {selectedSummaryLabels && selectedSummaryLabels.length > 0 && (
        <p className="text-xs font-semibold text-[var(--accent-terracotta)]">
          Kursi dipilih: {selectedSummaryLabels.join(", ")}
        </p>
      )}
    </div>
  );
}
