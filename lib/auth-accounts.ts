import type { User } from "@/types/user.types";

export type LocalAccountRecord = {
  id: string;
  name: string;
  email: string;
  whatsapp: string;
  password: string;
  roleId: number;
  roleLabel: string;
  provider: "Email" | "Google";
};

const ACCOUNTS_KEY = "concertgo_accounts_v2";
const SESSION_KEY = "concertgo_local_session_v2";

export const SEEDED_ACCOUNTS: LocalAccountRecord[] = [
  {
    id: "usr-nadia",
    name: "Nadia Kusuma",
    email: "nadia@concertgo.id",
    whatsapp: "081288997766",
    password: "coklat123",
    roleId: 4,
    roleLabel: "Penonton",
    provider: "Email",
  },
  {
    id: "usr-admin",
    name: "Nadia Putri",
    email: "admin@concertgo.id",
    whatsapp: "08119001122",
    password: "coklat123",
    roleId: 1,
    roleLabel: "Admin",
    provider: "Email",
  },
  {
    id: "usr-organizer",
    name: "Aditya Wijaya",
    email: "aditya@concertgo.id",
    whatsapp: "081233445566",
    password: "coklat123",
    roleId: 3,
    roleLabel: "Organizer",
    provider: "Email",
  },
  {
    id: "usr-staff",
    name: "Dina Lestari",
    email: "dina@concertgo.id",
    whatsapp: "081377889900",
    password: "coklat123",
    roleId: 5,
    roleLabel: "Staff Gate",
    provider: "Email",
  },
];

export function toSessionUser(acc: LocalAccountRecord): User {
  return {
    id: acc.id,
    name: acc.name,
    email: acc.email,
    roleId: acc.roleId,
    createdAt: "2026-09-01T09:00:00+07:00",
  };
}

export function loadLocalAccounts(): LocalAccountRecord[] {
  if (typeof window === "undefined") return [...SEEDED_ACCOUNTS];
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    if (!raw) return [...SEEDED_ACCOUNTS];
    const parsed = JSON.parse(raw) as LocalAccountRecord[];
    if (!Array.isArray(parsed) || parsed.length === 0) return [...SEEDED_ACCOUNTS];
    // Ensure seeded role accounts remain available
    const merged = [...parsed];
    for (const seed of SEEDED_ACCOUNTS) {
      if (!merged.some((a) => a.email.toLowerCase() === seed.email.toLowerCase())) {
        merged.push(seed);
      }
    }
    return merged;
  } catch {
    return [...SEEDED_ACCOUNTS];
  }
}

export function saveLocalAccounts(accounts: LocalAccountRecord[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadLocalSessionUser(): User | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
}

export function saveLocalSessionUser(user: User | null): void {
  if (typeof window === "undefined") return;
  try {
    if (user) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(SESSION_KEY);
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function authenticateLocalAccount(
  email: string,
  password: string,
): { user: User } | { error: string } {
  const cleanEmail = email.trim().toLowerCase();
  const accounts = loadLocalAccounts();
  const existing = accounts.find(
    (acc) => acc.email.toLowerCase() === cleanEmail,
  );
  if (existing) {
    if (existing.password !== password) {
      return { error: "Kata sandi tidak sesuai untuk alamat email tersebut." };
    }
    return { user: toSessionUser(existing) };
  }
  const inferredName = cleanEmail
    .split("@")[0]
    .replace(/[._-]+/g, " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
  const created: LocalAccountRecord = {
    id: `usr-${crypto.randomUUID().slice(0, 8)}`,
    name: inferredName || "Pengguna Concert-Go",
    email: cleanEmail,
    whatsapp: "",
    password,
    roleId: 4,
    roleLabel: "Penonton",
    provider: "Email",
  };
  saveLocalAccounts([...accounts, created]);
  return { user: toSessionUser(created) };
}

export function registerLocalAccount(input: {
  name: string;
  email: string;
  whatsapp?: string;
  password: string;
}): { user: User } | { error: string } {
  const cleanEmail = input.email.trim().toLowerCase();
  const accounts = loadLocalAccounts();
  if (accounts.some((acc) => acc.email.toLowerCase() === cleanEmail)) {
    return { error: "Email ini sudah terdaftar. Silakan masuk menggunakan akun Anda." };
  }
  const created: LocalAccountRecord = {
    id: `usr-${crypto.randomUUID().slice(0, 8)}`,
    name: input.name.trim(),
    email: cleanEmail,
    whatsapp: input.whatsapp?.trim() || "",
    password: input.password,
    roleId: 4,
    roleLabel: "Penonton",
    provider: "Email",
  };
  saveLocalAccounts([...accounts, created]);
  return { user: toSessionUser(created) };
}
