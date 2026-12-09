import { apiClient, getAccessToken } from "./api-client";
import type { BackendSeat, BackendTicketType } from "../types/order.types";

export const ticketService = {
  async getEventTicketTypes(eventId: string) {
    const hasToken = Boolean(getAccessToken());
    return apiClient<BackendTicketType[]>(
      `/events/${encodeURIComponent(eventId)}/ticket-types`,
      { method: "GET", authenticated: hasToken },
    );
  },

  async getTicketTypeSeats(ticketTypeId: string) {
    const hasToken = Boolean(getAccessToken());
    return apiClient<BackendSeat[]>(
      `/ticket-types/${encodeURIComponent(ticketTypeId)}/seats`,
      { method: "GET", authenticated: hasToken },
    );
  },
};
