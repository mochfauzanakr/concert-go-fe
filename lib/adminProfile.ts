"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { safeLocalStorage, type SessionUser } from "./userProfile";

export type AdminProfile = {
  name: string;
  email: string;
  role: string;
  phone: string;
  city: string;
  bio: string;
  initial: string;
  avatar: string | null;
};

export const DEFAULT_ADMIN_PROFILE: AdminProfile = {
  name: "Admin",
  email: "",
  role: "Admin",
  phone: "",
  city: "",
  bio: "",
  initial: "A",
  avatar: null,
};

export function adminRoleLabel(roleId?: number | null): string {
  switch (roleId) {
    case 1:
      return "Super Admin";
    case 2:
      return "Admin";
    case 3:
      return "Organizer";
    case 5:
      return "Staff Gate";
    default:
      return "Admin";
  }
}

interface AdminProfileState {
  profile: AdminProfile;
  ownerId: string | null;
  applyUser: (user: SessionUser) => void;
  resetSession: () => void;
  updateProfile: (updates: Partial<AdminProfile>) => void;
  removeAvatar: () => void;
}

export const useAdminProfile = create<AdminProfileState>()(
  persist(
    (set, get) => ({
      profile: DEFAULT_ADMIN_PROFILE,
      ownerId: null,
      applyUser: (user) => {
        const { profile, ownerId } = get();
        const sameOwner = ownerId && ownerId === user.id;
        const base = sameOwner ? profile : DEFAULT_ADMIN_PROFILE;
        const name = (user.name || "").trim() || DEFAULT_ADMIN_PROFILE.name;
        set({
          ownerId: user.id,
          profile: {
            ...base,
            name,
            email: (user.email || "").trim(),
            avatar: user.avatarUrl ?? base.avatar ?? null,
            initial:
              name
                .split(/\s+/)
                .slice(0, 2)
                .map((p) => p[0]?.toUpperCase() || "")
                .join("") || "A",
            role: adminRoleLabel(user.roleId),
          },
        });
      },
      resetSession: () =>
        set({ ownerId: null, profile: DEFAULT_ADMIN_PROFILE }),
      updateProfile: (updates) =>
        set((state) => ({
          profile: {
            ...state.profile,
            ...updates,
            initial: updates.name
              ? updates.name
                  .trim()
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((p) => p[0]?.toUpperCase() || "")
                  .join("") || "A"
              : state.profile.initial,
          },
        })),
      removeAvatar: () =>
        set((state) => ({
          profile: { ...state.profile, avatar: null },
        })),
    }),
    {
      name: "concertgo_backoffice_profile_v2",
      storage: createJSONStorage(safeLocalStorage),
    },
  ),
);
