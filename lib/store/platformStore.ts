"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { useSyncExternalStore } from "react";
import { createInitialPlatformData } from "@/lib/domain/model";
import { createPlatformActions } from "@/lib/domain/actions";
import { safeLocalStorage } from "@/lib/userProfile";
import type { PlatformStore } from "@/lib/domain/types";

export const PLATFORM_STORAGE_KEY = "concertgo-platform-v3";

export const usePlatformStore = create<PlatformStore>()(
  persist(
    (set, get) => ({
      ...createInitialPlatformData(),
      resetData() {
        set(createInitialPlatformData());
      },
      ...createPlatformActions(set, get),
    }),
    {
      name: PLATFORM_STORAGE_KEY,
      storage: createJSONStorage(safeLocalStorage),
      partialize: (state) => ({
        users: state.users,
        invites: state.invites,
        events: state.events,
        orders: state.orders,
        tickets: state.tickets,
        notifications: state.notifications,
        logs: state.logs,
        support: state.support,
        sessions: state.sessions,
      }),
    },
  ),
);

const subscribe = () => () => {};

export function usePlatformReady() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
