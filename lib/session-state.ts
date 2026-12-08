"use client";

import { create } from "zustand";
import type { User } from "@/types/user.types";

export type SessionStatus = "loading" | "authenticated" | "guest" | "unavailable";
export type SessionMode = "backend" | "local" | null;

export const useSessionState = create<{
  status: SessionStatus;
  user: User | null;
  error: string | null;
  mode: SessionMode;
}>(() => ({ status: "loading", user: null, error: null, mode: null }));
