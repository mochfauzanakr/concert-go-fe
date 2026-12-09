import { apiClient } from "./api-client";
import type {
  BackendOrderStatus,
  CheckInResponse,
  CheckoutRequest,
  OrderDetailResponse,
  OrderSummaryResponse,
} from "../types/order.types";

export interface GetOrdersParams {
  page?: number;
  limit?: number;
  status?: BackendOrderStatus | "";
}

function generateIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `idem-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

export const orderService = {
  async checkout(payload: CheckoutRequest, idempotencyKey?: string) {
    const key = idempotencyKey?.trim() || generateIdempotencyKey();
    return apiClient<OrderDetailResponse>("/orders/checkout", {
      method: "POST",
      headers: {
        "Idempotency-Key": key,
      },
      body: JSON.stringify(payload),
    });
  },

  async getMyOrders(params?: GetOrdersParams) {
    const search = new URLSearchParams();
    if (params?.page) search.set("page", String(params.page));
    if (params?.limit) search.set("limit", String(params.limit));
    if (params?.status) search.set("status", params.status);
    const qs = search.toString();
    return apiClient<OrderSummaryResponse[]>(`/orders${qs ? `?${qs}` : ""}`, {
      method: "GET",
    });
  },

  async getOrderDetail(orderId: string) {
    return apiClient<OrderDetailResponse>(
      `/orders/${encodeURIComponent(orderId)}`,
      { method: "GET" },
    );
  },

  async cancelOrder(orderId: string) {
    return apiClient<OrderDetailResponse>(
      `/orders/${encodeURIComponent(orderId)}/cancel`,
      { method: "POST" },
    );
  },

  async mockPayOrder(orderId: string) {
    return apiClient<OrderDetailResponse>(
      `/orders/${encodeURIComponent(orderId)}/mock-pay`,
      { method: "POST" },
    );
  },

  async checkInTicket(eventId: string, qrToken: string) {
    return apiClient<CheckInResponse>(
      `/events/${encodeURIComponent(eventId)}/tickets/check-in`,
      {
        method: "POST",
        body: JSON.stringify({ qrToken: qrToken.trim() }),
      },
    );
  },
};
