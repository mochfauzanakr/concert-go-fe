export interface User {
  id: string;
  roleId?: number | null;
  name: string;
  email: string;
  createdAt: string;
  avatarUrl?: string | null;
}

export interface UserListItem extends User {
  status: "ACTIVE" | "SUSPENDED";
}

export interface UserDetail extends UserListItem {
  provider: string;
}

export interface Role {
  id: number;
  name: string;
}

export interface UserProfile {
  name: string;
  username?: string;
  email: string;
  phone: string;
  city: string;
  birthdate?: string;
  bio: string;
  initial: string;
  badge: string;
  avatar: string | null;
  bgCover?: string | null;
  favoriteGenre?: string;
  memberSince?: string;
}
