export type BackendSeatingType = "AREA" | "SEATED";
export type BackendSeatStatus = "AVAILABLE" | "RESERVED" | "SOLD";
export type BackendOrderStatus = "PENDING" | "PAID" | "CANCELLED" | "EXPIRED";
export type BackendPaymentStatus = "PENDING" | "PAID" | "FAILED" | "EXPIRED";
export type BackendTicketStatus = "ISSUED" | "USED" | "REVOKED";

export interface BackendEventListItem {
  id: string;
  organizerId: string;
  name: string;
  bannerUrl?: string | null;
  category: string;
  city: string;
  location: string;
  startTime: string;
  endTime: string;
  status: string;
  inventoryMode: string;
  createdAt: string;
}

export interface BackendEventOrganizerSummary {
  userId: string;
  profileId?: string | null;
  orgName: string;
  logoUrl?: string | null;
}

export interface BackendEventArtist {
  id: string;
  name: string;
  bio?: string | null;
  avatarUrl?: string | null;
}

export interface BackendEventTicketSummary {
  totalAvailable: number;
  lowestPrice: number | null;
  soldOut: boolean;
}

export interface BackendEventDetail {
  id: string;
  name: string;
  description: string;
  bannerUrl?: string | null;
  category: string;
  city: string;
  location: string;
  startTime: string;
  endTime: string;
  status: string;
  inventoryMode: string;
  leadOrganizer?: BackendEventOrganizerSummary | null;
  coOrganizers: Array<{
    userId: string;
    name: string;
    orgName: string;
    logoUrl?: string | null;
    assignedAt: string;
  }>;
  artists: BackendEventArtist[];
  ticketSummary: BackendEventTicketSummary;
  createdAt: string;
  updatedAt: string;
}

export interface BackendInventory {
  id: string;
  channel: string;
  quota: number;
  sold: number;
  reserved: number;
  available: number;
}

export interface BackendPricingPhase {
  id: string;
  name: string;
  price: string | number;
  quota: number | null;
  sold: number;
  reserved: number;
  startAt: string;
  endAt: string;
  isActive: boolean;
}

export interface BackendTicketType {
  id: string;
  eventId: string;
  name: string;
  description?: string | null;
  seatingType: BackendSeatingType;
  availableCount: number;
  inventories?: BackendInventory[];
  pricingPhases: BackendPricingPhase[];
  createdAt: string;
  updatedAt: string;
}

export interface BackendSeat {
  id: string;
  rowLabel: string;
  seatNumber: number;
  label: string;
  status: BackendSeatStatus;
}

export interface CheckoutItemRequest {
  ticketTypeId: string;
  pricingPhaseId: string;
  quantity: number;
  seatIds?: string[];
}

export interface CheckoutRequest {
  items: CheckoutItemRequest[];
  voucherCodes?: string[];
  paymentMethod: string;
}

export interface OrderSummaryResponse {
  id: string;
  orderCode: string;
  eventId: string;
  status: BackendOrderStatus;
  subtotalAmount: string | number;
  discountAmount: string | number;
  platformFeeAmount: string | number;
  totalAmount: string | number;
  expiresAt: string;
  createdAt: string;
}

export interface OrderItemResponse {
  id: string;
  ticketTypeId: string;
  ticketTypeName: string;
  pricingPhaseId: string;
  pricingPhaseName: string;
  quantity: number;
  unitPrice: string | number;
  subtotal: string | number;
}

export interface PaymentResponse {
  id: string;
  provider: string;
  providerTxId?: string | null;
  paymentMethod: string;
  paymentUrl?: string | null;
  snapToken?: string | null;
  amount: string | number;
  status: BackendPaymentStatus;
  paidAt?: string | null;
  expiredAt: string;
}

export interface TicketResponse {
  id: string;
  orderItemId: string;
  ticketTypeId: string;
  seatId?: string | null;
  ticketCode: string;
  qrToken: string;
  status: BackendTicketStatus;
  checkedInAt?: string | null;
}

export interface OrderDetailResponse {
  id: string;
  userId: string;
  eventId: string;
  orderCode: string;
  buyerEmail: string;
  status: BackendOrderStatus;
  subtotalAmount: string | number;
  discountAmount: string | number;
  platformFeeAmount: string | number;
  totalAmount: string | number;
  expiresAt: string;
  createdAt: string;
  updatedAt: string;
  items: OrderItemResponse[];
  payment?: PaymentResponse | null;
  tickets?: TicketResponse[];
}

export interface CheckInResponse {
  ticketId: string;
  ticketCode: string;
  orderId: string;
  orderCode: string;
  eventId: string;
  ticketTypeName: string;
  seatLabel?: string | null;
  buyerEmail: string;
  status: BackendTicketStatus;
  checkedInAt: string;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string | null | undefined): boolean {
  return Boolean(value && UUID_REGEX.test(value.trim()));
}

export function parseDecimal(value: string | number | null | undefined): number {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  if (typeof value === "string") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

export function pricingPhaseRemaining(phase: BackendPricingPhase): number | null {
  if (phase.quota == null) return null;
  return Math.max(0, phase.quota - phase.sold - phase.reserved);
}

export function isPricingPhaseCurrentlyActive(
  phase: BackendPricingPhase,
  nowMs = Date.now(),
): boolean {
  if (typeof phase.isActive === "boolean") return phase.isActive;
  const start = Date.parse(phase.startAt);
  const end = Date.parse(phase.endAt);
  if (Number.isNaN(start) || Number.isNaN(end)) return true;
  return nowMs >= start && nowMs <= end;
}
