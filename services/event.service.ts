import { apiClient } from "./api-client";
import type {
  BackendEventDetail,
  BackendEventListItem,
} from "../types/order.types";

export interface GetEventsParams {
  page?: number;
  limit?: number;
  search?: string;
  city?: string;
  category?: string;
}

function toQueryString(params?: Record<string, string | number | undefined>) {
  if (!params) return "";
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && String(value).trim() !== "") {
      search.set(key, String(value));
    }
  }
  const qs = search.toString();
  return qs ? `?${qs}` : "";
}

export const eventService = {
  async getEvents(params?: GetEventsParams) {
    return apiClient<BackendEventListItem[]>(
      `/events${toQueryString(params as Record<string, string | number | undefined>)}`,
      { method: "GET", authenticated: false },
    );
  },

  async getEventById(id: string) {
    return apiClient<BackendEventDetail>(`/events/${encodeURIComponent(id)}`, {
      method: "GET",
      authenticated: false,
    });
  },

  async getOrganizerEvents(params?: GetEventsParams) {
    return apiClient<BackendEventListItem[]>(
      `/organizers/events${toQueryString(params as Record<string, string | number | undefined>)}`,
      { method: "GET", authenticated: true },
    );
  },
};
