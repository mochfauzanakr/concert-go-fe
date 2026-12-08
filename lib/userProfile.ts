"use client";

import { create } from "zustand";
import { persist, createJSONStorage, type StateStorage } from "zustand/middleware";
import type { UserProfile } from "@/types/user.types";

export type { UserProfile };

const noopStorage: StateStorage = {
  getItem: () => null,
  setItem: () => {},
  removeItem: () => {},
};

export const safeLocalStorage = () =>
  typeof window !== "undefined" &&
  typeof window.localStorage?.getItem === "function"
    ? window.localStorage
    : noopStorage;

export const PRESET_BACKGROUNDS = [
  {
    id: "intimate-wood-stage",
    name: "Espresso Intimate Stage",
    url: "/assets/hero-concert.jpg",
    preview: "/assets/hero-concert.jpg",
    desc: "Panggung akustik kayu hangat dengan pencahayaan bohlam amber",
  },
  {
    id: "jazz-lounge",
    name: "Midnight Jazz Lounge",
    url: "/assets/concert-jazz.jpg",
    preview: "/assets/concert-jazz.jpg",
    desc: "Suasana teater jazz intim bernuansa sepia & karamel",
  },
  {
    id: "symphony-hall",
    name: "Walnut Symphony Hall",
    url: "/assets/concert-orchestra.jpg",
    preview: "/assets/concert-orchestra.jpg",
    desc: "Kemegahan aula orkestra klasik berpanel kayu hangat",
  },
  {
    id: "indie-twilight",
    name: "Twilight Folk Amphitheater",
    url: "/assets/concert-indie-folk.jpg",
    preview: "/assets/concert-indie-folk.jpg",
    desc: "Amphitheater batu terbuka di bawah lampu string senja",
  },
  {
    id: "rock-tungsten",
    name: "Tungsten Rock Club",
    url: "/assets/concert-rock-live.jpg",
    preview: "/assets/concert-rock-live.jpg",
    desc: "Sorotan lampu tembaga hangat di ruang pertunjukan alternatif",
  },
  {
    id: "heritage-courtyard",
    name: "Heritage Courtyard Fest",
    url: "/assets/concert-koplo-fest.jpg",
    preview: "/assets/concert-koplo-fest.jpg",
    desc: "Pesta musik malam di pelataran pendopo bersejarah",
  },
];

export const PRESET_AVATARS = [
  {
    id: "avatar-1",
    url: "/assets/concert-pop-stage.jpg",
    label: "Festival Goer",
  },
  {
    id: "avatar-2",
    url: "/assets/concert-indie-folk.jpg",
    label: "Indie Soul",
  },
  {
    id: "avatar-3",
    url: "/assets/concert-jazz.jpg",
    label: "Jazz Enthusiast",
  },
  {
    id: "avatar-4",
    url: "/assets/concert-rnb-soul.jpg",
    label: "Soul & R&B Lover",
  },
];

export const GUEST_PROFILE: UserProfile = {
  name: "Pengguna",
  username: "penonton",
  email: "",
  phone: "",
  city: "Jakarta",
  birthdate: "",
  bio: "Penikmat pertunjukan musik live, sesi akustik intim, dan orkestra pilihan di Indonesia.",
  initial: "P",
  badge: "Penonton",
  avatar: null,
  bgCover: null,
  favoriteGenre: "Jazz & Soul",
  memberSince: "2026",
};

export const DEFAULT_PROFILE: UserProfile = GUEST_PROFILE;

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  roleId?: number | null;
  createdAt?: string;
  avatarUrl?: string | null;
};

export function roleBadge(roleId?: number | null): string {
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
      return "Penonton";
  }
}

export function compressImageFile(
  file: File,
  options: { maxWidth?: number; maxHeight?: number; quality?: number } = {},
): Promise<string> {
  const { maxWidth = 360, maxHeight = 360, quality = 0.85 } = options;

  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) {
      reject(new Error("File yang dipilih bukan gambar"));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Gagal membaca file"));
    reader.onload = (e) => {
      const img = new Image();
      img.onerror = () => reject(new Error("Gagal memuat format gambar"));
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, width);
        canvas.height = Math.max(1, height);

        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(e.target?.result as string);
          return;
        }

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = e.target?.result as string;
    };
    reader.readAsDataURL(file);
  });
}

interface UserProfileState {
  profile: UserProfile;
  ownerId: string | null;
  overridesByUser: Record<string, Partial<UserProfile>>;
  applyUser: (user: SessionUser) => void;
  resetSession: () => void;
  updateProfile: (updates: Partial<UserProfile>) => UserProfile;
  removeAvatar: () => UserProfile;
  removeBgCover: () => UserProfile;
}

function computeInitial(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || "")
      .join("") || "P"
  );
}

export const useUserProfile = create<UserProfileState>()(
  persist(
    (set, get) => ({
      profile: GUEST_PROFILE,
      ownerId: null,
      overridesByUser: {},
      applyUser: (user) => {
        const { profile, ownerId, overridesByUser } = get();
        const overrides = overridesByUser[user.id] ?? {};
        const sameOwner = ownerId && ownerId === user.id;
        const base = sameOwner ? profile : GUEST_PROFILE;
        const name =
          (overrides.name ?? (user.name || "")).trim() || GUEST_PROFILE.name;
        const email = (user.email || "").trim();
        const username =
          overrides.username ??
          (email ? email.split("@")[0] : base.username || "penonton");

        set({
          ownerId: user.id,
          profile: {
            ...base,
            ...overrides,
            name,
            email,
            username,
            avatar:
              overrides.avatar !== undefined
                ? overrides.avatar
                : (user.avatarUrl ?? base.avatar ?? null),
            bgCover:
              overrides.bgCover !== undefined
                ? overrides.bgCover
                : (base.bgCover ?? null),
            city: overrides.city ?? (base.city || "Jakarta"),
            favoriteGenre:
              overrides.favoriteGenre ?? (base.favoriteGenre || "Jazz & Soul"),
            bio: overrides.bio ?? (base.bio || GUEST_PROFILE.bio),
            initial: computeInitial(name),
            badge: roleBadge(user.roleId),
            memberSince: user.createdAt
              ? String(new Date(user.createdAt).getFullYear())
              : base.memberSince || "2026",
          },
        });
      },
      resetSession: () => set({ ownerId: null, profile: GUEST_PROFILE }),
      updateProfile: (updates) => {
        const { profile, ownerId, overridesByUser } = get();
        const updated = { ...profile, ...updates };
        if (updates.name) {
          updated.initial = computeInitial(updates.name);
        }
        set({
          profile: updated,
          overridesByUser: ownerId
            ? {
                ...overridesByUser,
                [ownerId]: { ...(overridesByUser[ownerId] ?? {}), ...updates },
              }
            : overridesByUser,
        });
        return updated;
      },
      removeAvatar: () => {
        const { profile, ownerId, overridesByUser } = get();
        const updated = { ...profile, avatar: null };
        set({
          profile: updated,
          overridesByUser: ownerId
            ? {
                ...overridesByUser,
                [ownerId]: { ...(overridesByUser[ownerId] ?? {}), avatar: null },
              }
            : overridesByUser,
        });
        return updated;
      },
      removeBgCover: () => {
        const { profile, ownerId, overridesByUser } = get();
        const updated = { ...profile, bgCover: null };
        set({
          profile: updated,
          overridesByUser: ownerId
            ? {
                ...overridesByUser,
                [ownerId]: {
                  ...(overridesByUser[ownerId] ?? {}),
                  bgCover: null,
                },
              }
            : overridesByUser,
        });
        return updated;
      },
    }),
    {
      name: "concertgo_front_profile_v3",
      storage: createJSONStorage(safeLocalStorage),
    },
  ),
);
