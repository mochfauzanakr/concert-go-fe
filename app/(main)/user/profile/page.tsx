"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Camera, Check, Music, Palette, User } from "lucide-react";
import { useUserProfile, type UserProfile } from "@/lib/userProfile";
import { useSessionState } from "@/lib/session-state";
import { applySessionUser } from "@/lib/session";
import { loadLocalAccounts, saveLocalAccounts } from "@/lib/auth-accounts";
import { userService } from "@/services/user.service";
import { UserShell } from "@/components/ui/PlatformUI";
import {
  ProfileHeroCard,
  StatsAndLoyaltyRow,
} from "@/components/profile/ProfileHero";
import {
  AccountInfoTab,
  BackgroundCustomizerTab,
  AvatarCustomizerTab,
  GenrePreferencesTab,
} from "@/components/profile/ProfileTabs";
import { LiveBerandaPreview } from "@/components/profile/ProfileSidebar";

export default function UserProfilePage() {
  const { profile, updateProfile, removeAvatar, removeBgCover } =
    useUserProfile();
  const sessionUser = useSessionState((s) => s.user);
  const sessionMode = useSessionState((s) => s.mode);

  const [activeTab, setActiveTab] = useState<
    "info" | "background" | "avatar" | "genre"
  >("info");
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  function showToast(msg: string) {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3200);
  }

  function syncIdentityUpdate(updates: Partial<UserProfile>) {
    const updated = updateProfile(updates);
    if (!sessionUser) return;

    const nextName = (updates.name ?? sessionUser.name).trim();
    const nextAvatar =
      updates.avatar !== undefined ? updates.avatar : sessionUser.avatarUrl;

    if (sessionMode === "local") {
      if (updates.name) {
        const accounts = loadLocalAccounts().map((acc) =>
          acc.email.toLowerCase() === sessionUser.email.toLowerCase()
            ? { ...acc, name: nextName }
            : acc,
        );
        saveLocalAccounts(accounts);
      }
      applySessionUser(
        { ...sessionUser, name: nextName, avatarUrl: nextAvatar },
        "local",
      );
    } else if (sessionMode === "backend" && updates.name && nextName.length >= 2) {
      userService
        .updateProfile(nextName)
        .then(() => userService.getProfile())
        .then((refreshed) => applySessionUser(refreshed, "backend"))
        .catch(() => {
          // Simpan lokal tetap terjaga meski server belum terjangkau
        });
    }

    return updated;
  }

  const tabs = [
    { id: "info", label: "Informasi Akun", icon: User },
    { id: "background", label: "Tema & Background", icon: Palette },
    { id: "avatar", label: "Ganti Foto Profil", icon: Camera },
    { id: "genre", label: "Preferensi Musik & Kota", icon: Music },
  ] as const;

  return (
    <UserShell>
      {/* Banner Cover & Header Profil Interaktif */}
      <ProfileHeroCard
        profile={profile}
        onUpdate={(updates) => {
          syncIdentityUpdate(updates);
          if (updates.avatar) {
            showToast("Foto profil baru berhasil dipasang!");
          } else if (updates.bgCover) {
            showToast("Background cover profil berhasil diperbarui!");
          }
        }}
        onRemoveAvatar={() => {
          removeAvatar();
          if (sessionUser && sessionMode === "local") {
            applySessionUser({ ...sessionUser, avatarUrl: null }, "local");
          }
          showToast("Foto profil berhasil dihapus (kembali ke inisial).");
        }}
        onRemoveBackground={() => {
          removeBgCover();
          showToast("Background tema berhasil dihapus (kembali ke standar).");
        }}
        onSwitchTab={(tab) => setActiveTab(tab)}
      />

      {/* Baris Statistik Aktivitas Pengguna */}
      <StatsAndLoyaltyRow />

      {/* Navigasi 4 Tab Profil */}
      <div
        role="tablist"
        aria-label="Tab pengelolaan profil"
        className="flex flex-wrap items-center gap-2 border-b border-[var(--border-subtle)] pb-3.5 text-sm font-semibold"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2.5 text-xs font-bold transition-all sm:text-sm ${
                active
                  ? "bg-[var(--brown-espresso)] text-[var(--bg-cream-primary)] shadow-sm"
                  : "border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] text-[var(--brown-cocoa)] hover:border-[var(--accent-caramel)] hover:text-[var(--brown-espresso)]"
              }`}
            >
              <Icon
                size={15}
                className={
                  active
                    ? "text-[var(--accent-gold)]"
                    : "text-[var(--accent-caramel)]"
                }
              />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Konten Tab + Sidebar Preview & Akses Cepat */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[2fr_1fr]">
        <div>
          {activeTab === "info" && (
            <AccountInfoTab
              profile={profile}
              onSave={(updates) => {
                syncIdentityUpdate(updates);
                showToast(
                  "Informasi akun berhasil disimpan dan disinkronkan!",
                );
              }}
            />
          )}

          {activeTab === "background" && (
            <BackgroundCustomizerTab
              profile={profile}
              onSelectBg={(url) => {
                updateProfile({ bgCover: url });
                showToast("Background tema konser berhasil diterapkan!");
              }}
              onRemoveBg={() => {
                removeBgCover();
                showToast("Background tema dihapus. Kembali ke tampilan standar.");
              }}
            />
          )}

          {activeTab === "avatar" && (
            <AvatarCustomizerTab
              profile={profile}
              onSelectAvatar={(url) => {
                syncIdentityUpdate({ avatar: url });
                showToast("Foto profil baru berhasil dipasang!");
              }}
              onRemoveAvatar={() => {
                removeAvatar();
                if (sessionUser && sessionMode === "local") {
                  applySessionUser({ ...sessionUser, avatarUrl: null }, "local");
                }
                showToast("Foto profil dihapus (menggunakan inisial).");
              }}
            />
          )}

          {activeTab === "genre" && (
            <GenrePreferencesTab
              profile={profile}
              onSaveGenre={(genre, city) => {
                updateProfile({ favoriteGenre: genre, city });
                showToast("Preferensi musik dan kota berhasil diperbarui!");
              }}
            />
          )}
        </div>

        <div className="space-y-6">
          <LiveBerandaPreview profile={profile} />
        </div>
      </div>

      {/* Floating Editorial Toast */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            role="status"
            aria-live="polite"
            className="cg-toast flex items-center gap-2.5"
          >
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--accent-caramel)] text-white">
              <Check size={12} />
            </span>
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </UserShell>
  );
}
