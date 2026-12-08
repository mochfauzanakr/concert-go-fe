"use client";

import { useState, useRef, useEffect } from "react";
import { Check, Lightbulb, MapPin, Upload } from "lucide-react";
import {
  type UserProfile,
  PRESET_BACKGROUNDS,
  PRESET_AVATARS,
  compressImageFile,
} from "@/lib/userProfile";
import { CURATED_CITIES, INDONESIAN_GENRES } from "@/lib/curatedConcerts";

export function AccountInfoTab({
  profile,
  onSave,
}: {
  profile: UserProfile;
  onSave: (updates: Partial<UserProfile>) => void;
}) {
  const [formData, setFormData] = useState({
    name: profile.name || "",
    username: profile.username || "",
    email: profile.email || "",
    city: profile.city || "",
    birthdate: profile.birthdate || "",
    bio: profile.bio || "",
  });

  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    if (!isEditing) {
      setFormData({
        name: profile.name || "",
        username: profile.username || "",
        email: profile.email || "",
        city: profile.city || "",
        birthdate: profile.birthdate || "",
        bio: profile.bio || "",
      });
    }
  }, [profile, isEditing]);

  function handleChange(field: string, value: string) {
    setFormData((prev) => ({ ...prev, [field]: value }));
  }

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    onSave(formData);
    setIsEditing(false);
  }

  function inputStyling(editable: boolean) {
    return `mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm font-medium transition-all outline-none ${
      editable
        ? "border-[var(--border-strong)] bg-[var(--bg-cream-primary)] text-[var(--brown-espresso)] focus:border-[var(--accent-caramel)] focus:bg-[var(--bg-cream-card)] focus:ring-3 focus:ring-[var(--accent-caramel)]/15"
        : "border-transparent bg-[var(--bg-cream-secondary)]/70 text-[var(--brown-mocha)] cursor-not-allowed"
    }`;
  }

  return (
    <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] p-6 shadow-xs sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-5">
        <div>
          <span className="cg-section-kicker">Data Diri Penonton</span>
          <h2 className="font-serif text-2xl font-bold text-[var(--brown-espresso)]">
            Informasi Akun &amp; Data Diri
          </h2>
          <p className="mt-0.5 text-xs text-[var(--brown-mocha)]">
            Data ini digunakan untuk konfirmasi E-Ticket QR resmi dan penukaran
            gelang di gerbang venue.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsEditing(!isEditing)}
          className="cg-btn cg-btn-secondary cg-btn-sm"
        >
          {isEditing ? "Batal Ubah" : "Edit Informasi"}
        </button>
      </div>

      <form onSubmit={handleFormSubmit} className="mt-6 space-y-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-bold text-[var(--brown-cocoa)]">
              Nama Lengkap
            </label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={100}
              value={formData.name}
              disabled={!isEditing}
              onChange={(e) => handleChange("name", e.target.value)}
              className={inputStyling(isEditing)}
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[var(--brown-cocoa)]">
              Username (Tidak dapat diubah)
            </label>
            <div className="flex items-center">
              <span className="mr-1.5 mt-1.5 font-mono text-sm font-bold text-[var(--brown-mocha)]">
                @
              </span>
              <input
                type="text"
                value={formData.username}
                disabled={true}
                className={inputStyling(false)}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[var(--brown-cocoa)]">
              Alamat Email Akun
            </label>
            <input
              type="email"
              value={formData.email}
              disabled={true}
              className={inputStyling(false)}
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[var(--brown-cocoa)]">
              Kota Domisili
            </label>
            <input
              type="text"
              value={formData.city}
              disabled={!isEditing}
              onChange={(e) => handleChange("city", e.target.value)}
              className={inputStyling(isEditing)}
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-[var(--brown-cocoa)]">
              Tanggal Lahir
            </label>
            {!isEditing && !formData.birthdate ? (
              <div className="mt-1.5 w-full rounded-xl bg-[var(--bg-cream-secondary)]/70 px-3.5 py-2.5 text-sm italic text-[var(--brown-mocha)]">
                Belum diisi
              </div>
            ) : (
              <input
                type="date"
                value={formData.birthdate}
                disabled={!isEditing}
                onChange={(e) => handleChange("birthdate", e.target.value)}
                className={inputStyling(isEditing)}
              />
            )}
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-[var(--brown-cocoa)]">
            Bio Singkat
          </label>
          <textarea
            rows={3}
            value={formData.bio}
            disabled={!isEditing}
            onChange={(e) => handleChange("bio", e.target.value)}
            className={`${inputStyling(isEditing)} resize-none`}
          />
        </div>

        {isEditing && (
          <div className="flex flex-wrap justify-end gap-3 border-t border-[var(--border-subtle)] pt-4">
            <button
              type="button"
              onClick={() => {
                setFormData({
                  name: profile.name || "",
                  username: profile.username || "",
                  email: profile.email || "",
                  city: profile.city || "",
                  birthdate: profile.birthdate || "",
                  bio: profile.bio || "",
                });
                setIsEditing(false);
              }}
              className="cg-btn cg-btn-ghost cg-btn-sm"
            >
              Batal
            </button>
            <button type="submit" className="cg-btn cg-btn-caramel cg-btn-sm">
              Simpan &amp; Terapkan
            </button>
          </div>
        )}
      </form>
    </div>
  );
}

export function BackgroundCustomizerTab({
  profile,
  onSelectBg,
  onRemoveBg,
}: {
  profile: UserProfile;
  onSelectBg: (url: string) => void;
  onRemoveBg: () => void;
}) {
  const customFileRef = useRef<HTMLInputElement>(null);

  async function handleCustomUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, {
        maxWidth: 1920,
        maxHeight: 1080,
        quality: 0.88,
      });
      onSelectBg(compressed);
    } catch {
      const reader = new FileReader();
      reader.onload = () => {
        onSelectBg(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
    e.target.value = "";
  }

  return (
    <div className="space-y-6 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] p-6 shadow-xs sm:p-8">
      <div className="flex flex-col justify-between gap-3 border-b border-[var(--border-subtle)] pb-5 sm:flex-row sm:items-center">
        <div>
          <span className="cg-section-kicker">Tema Visual Profil</span>
          <h2 className="font-serif text-2xl font-bold text-[var(--brown-espresso)]">
            Kustomisasi Background &amp; Tema
          </h2>
          <p className="mt-0.5 text-xs text-[var(--brown-mocha)]">
            Pilih suasana panggung konser favorit Anda untuk mempercantik banner
            profil dan pratinjau beranda.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => customFileRef.current?.click()}
            className="cg-btn cg-btn-primary cg-btn-sm"
          >
            <Upload size={14} /> Upload Gambar
          </button>
          <input
            ref={customFileRef}
            type="file"
            accept="image/*"
            onChange={handleCustomUpload}
            className="hidden"
          />

          {profile.bgCover && (
            <button
              type="button"
              onClick={onRemoveBg}
              className="demo-button demo-button-danger !min-h-9 !px-3.5 !py-1.5 !text-xs"
            >
              Hapus Background
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {PRESET_BACKGROUNDS.map((bg) => {
          const isSelected = profile.bgCover === bg.url;
          return (
            <button
              key={bg.id}
              type="button"
              onClick={() => onSelectBg(bg.url)}
              className={`group relative cursor-pointer overflow-hidden rounded-2xl border-2 text-left transition-all ${
                isSelected
                  ? "border-[var(--accent-caramel)] ring-4 ring-[var(--accent-caramel)]/20 shadow-lg"
                  : "border-[var(--border-subtle)] shadow-xs hover:border-[var(--accent-caramel)]/60"
              }`}
            >
              <div className="relative h-36 w-full overflow-hidden bg-[var(--brown-espresso)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={bg.preview}
                  alt={bg.name}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#2A1C14]/90 via-[#2A1C14]/30 to-transparent" />

                {isSelected && (
                  <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-[var(--accent-caramel)] px-2.5 py-0.5 text-[10px] font-bold text-white shadow-md">
                    <Check size={11} /> Terpasang
                  </span>
                )}

                <div className="absolute bottom-3 left-3.5 right-3.5 text-[#FAF6F0]">
                  <p className="font-serif text-base font-bold">{bg.name}</p>
                  <p className="line-clamp-1 text-[11px] text-[#FAF6F0]/80">
                    {bg.desc}
                  </p>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      <div className="rounded-2xl border border-dashed border-[var(--accent-caramel)]/45 bg-[var(--bg-cream-secondary)]/70 p-4 text-xs text-[var(--brown-cocoa)]">
        <p className="flex items-center gap-1.5 font-bold text-[var(--accent-terracotta)]">
          <Lightbulb size={14} /> Bebas Ubah &amp; Hapus Kapan Saja
        </p>
        <p className="mt-1 leading-relaxed">
          Anda dapat memilih latar panggung editorial di atas atau mengunggah
          foto konser pribadi Anda sendiri. Klik{" "}
          <strong>Hapus Background</strong> untuk kembali ke tampilan standar.
        </p>
      </div>
    </div>
  );
}

export function AvatarCustomizerTab({
  profile,
  onSelectAvatar,
  onRemoveAvatar,
}: {
  profile: UserProfile;
  onSelectAvatar: (url: string) => void;
  onRemoveAvatar: () => void;
}) {
  const avatarUploadRef = useRef<HTMLInputElement>(null);

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, {
        maxWidth: 360,
        maxHeight: 360,
        quality: 0.85,
      });
      onSelectAvatar(compressed);
    } catch {
      const reader = new FileReader();
      reader.onload = () => {
        onSelectAvatar(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
    e.target.value = "";
  }

  return (
    <div className="space-y-6 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] p-6 shadow-xs sm:p-8">
      <div className="flex flex-col justify-between gap-3 border-b border-[var(--border-subtle)] pb-5 sm:flex-row sm:items-center">
        <div>
          <span className="cg-section-kicker">Foto Identitas</span>
          <h2 className="font-serif text-2xl font-bold text-[var(--brown-espresso)]">
            Pilihan Foto Profil &amp; Avatar
          </h2>
          <p className="mt-0.5 text-xs text-[var(--brown-mocha)]">
            Pilih karakter Concert-Goer bernuansa hangat atau unggah foto
            pribadi Anda.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => avatarUploadRef.current?.click()}
            className="cg-btn cg-btn-primary cg-btn-sm"
          >
            <Upload size={14} /> Upload Foto Pribadi
          </button>
          <input
            ref={avatarUploadRef}
            type="file"
            accept="image/*"
            onChange={handleUpload}
            className="hidden"
          />

          {profile.avatar && (
            <button
              type="button"
              onClick={onRemoveAvatar}
              className="demo-button demo-button-danger !min-h-9 !px-3.5 !py-1.5 !text-xs"
            >
              Hapus Foto (Inisial)
            </button>
          )}
        </div>
      </div>

      <div>
        <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-[var(--brown-mocha)]">
          Pilihan Karakter Concert-Goer
        </h3>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {PRESET_AVATARS.map((av) => {
            const isSelected = profile.avatar === av.url;
            return (
              <button
                key={av.id}
                type="button"
                onClick={() => onSelectAvatar(av.url)}
                className={`flex cursor-pointer flex-col items-center rounded-2xl border p-4 text-center transition-all ${
                  isSelected
                    ? "border-[var(--accent-caramel)] bg-[var(--bg-cream-secondary)] ring-2 ring-[var(--accent-caramel)] shadow-md"
                    : "border-[var(--border-subtle)] bg-[var(--bg-cream-primary)] hover:border-[var(--accent-caramel)]/50"
                }`}
              >
                <div className="relative h-20 w-20 overflow-hidden rounded-full border-2 border-[var(--bg-cream-card)] shadow-md">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={av.url}
                    alt={av.label}
                    className="h-full w-full object-cover"
                  />
                  {isSelected && (
                    <div className="absolute inset-0 flex items-center justify-center bg-[var(--brown-espresso)]/60 text-[#D4A977]">
                      <Check size={22} />
                    </div>
                  )}
                </div>
                <p className="mt-2.5 text-xs font-bold text-[var(--brown-espresso)]">
                  {av.label}
                </p>
                <span className="text-[10px] text-[var(--brown-mocha)]">
                  Preset Avatar
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function GenrePreferencesTab({
  profile,
  onSaveGenre,
}: {
  profile: UserProfile;
  onSaveGenre: (genre: string, city: string) => void;
}) {
  const [selectedGenre, setSelectedGenre] = useState(
    profile.favoriteGenre || INDONESIAN_GENRES[0],
  );
  const [selectedCity, setSelectedCity] = useState(
    profile.city || CURATED_CITIES[0],
  );

  return (
    <div className="space-y-6 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] p-6 shadow-xs sm:p-8">
      <div className="border-b border-[var(--border-subtle)] pb-5">
        <span className="cg-section-kicker">Kurasi Personal</span>
        <h2 className="font-serif text-2xl font-bold text-[var(--brown-espresso)]">
          Preferensi Konser &amp; Kota
        </h2>
        <p className="mt-0.5 text-xs text-[var(--brown-mocha)]">
          Rekomendasi konser dari 36 jadwal aktif akan menyesuaikan genre dan
          kota pilihan Anda.
        </p>
      </div>

      <div>
        <label className="mb-2.5 block text-xs font-bold uppercase tracking-wider text-[var(--brown-cocoa)]">
          Genre Musik Kesukaan
        </label>
        <div className="flex flex-wrap gap-2">
          {INDONESIAN_GENRES.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setSelectedGenre(g)}
              className={`cg-pill-btn ${selectedGenre === g ? "active" : ""}`}
            >
              {g}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="mb-2.5 block text-xs font-bold uppercase tracking-wider text-[var(--brown-cocoa)]">
          Kota Utama Berburu Tiket
        </label>
        <div className="flex flex-wrap gap-2">
          {CURATED_CITIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setSelectedCity(c)}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition ${
                selectedCity === c
                  ? "border-[var(--accent-caramel)] bg-[var(--accent-caramel)] text-white shadow-sm"
                  : "border-[var(--border-subtle)] bg-[var(--bg-cream-primary)] text-[var(--brown-cocoa)] hover:bg-[var(--bg-cream-secondary)]"
              }`}
            >
              <MapPin size={12} /> {c}
            </button>
          ))}
        </div>
      </div>

      <div className="flex justify-end border-t border-[var(--border-subtle)] pt-4">
        <button
          type="button"
          onClick={() => onSaveGenre(selectedGenre, selectedCity)}
          className="cg-btn cg-btn-caramel cg-btn-sm"
        >
          Terapkan Preferensi
        </button>
      </div>
    </div>
  );
}
