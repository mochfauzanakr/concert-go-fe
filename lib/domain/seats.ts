import { orderStatus } from "@/lib/domain/model";
import type { PlatformOrder } from "@/lib/domain/types";

export type CuratedSeat = {
  id: string;
  rowLabel: string;
  seatNumber: number;
  label: string;
  status: "AVAILABLE" | "BOOKED";
};

export function isSeatedCuratedTier(
  tierName: string,
  tierId?: string,
): boolean {
  if (tierId === "vip" || tierId === "balc") return true;
  if (tierId === "fest") return false;
  const lower = (tierName || "").toLowerCase();
  if (
    lower.includes("standing") ||
    lower.includes("festival") ||
    lower.includes("pit") ||
    /\bga\b/.test(lower)
  ) {
    return false;
  }
  return (
    lower.includes("vip") ||
    lower.includes("seated") ||
    lower.includes("balkon") ||
    lower.includes("balcony") ||
    lower.includes("tribun") ||
    lower.includes("lounge") ||
    lower.includes("table") ||
    lower.includes("kursi") ||
    /\bcat\s*\d/.test(lower)
  );
}

export function getCuratedSeatsForTier(
  eventId: string,
  tierName: string,
  orders: PlatformOrder[],
  tierId?: string,
): CuratedSeat[] {
  const lower = (tierName || "").toLowerCase();
  const isBalcony =
    tierId === "balc" ||
    lower.includes("balkon") ||
    lower.includes("balcony") ||
    lower.includes("tribun");
  const rows = isBalcony ? ["C", "D"] : ["A", "B"];
  const seatsPerRow = 5;

  const occupied = new Set<string>();
  for (const order of orders) {
    if (order.eventId !== eventId || order.tier !== tierName) continue;
    const status = orderStatus(order);
    if (status !== "pending" && status !== "paid") continue;
    for (const label of order.seats || []) {
      occupied.add(label.trim().toUpperCase());
    }
  }

  const list: CuratedSeat[] = [];
  for (const row of rows) {
    for (let num = 1; num <= seatsPerRow; num++) {
      const label = `${row}-${num}`;
      list.push({
        id: label,
        rowLabel: row,
        seatNumber: num,
        label,
        status: occupied.has(label) ? "BOOKED" : "AVAILABLE",
      });
    }
  }
  return list;
}
