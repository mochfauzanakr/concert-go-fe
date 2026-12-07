"use client";

import type { ReactNode } from "react";
import { VisitorHeader } from "@/components/layout/VisitorHeader";

export type ActiveNavPage =
  | "beranda"
  | "tickets"
  | "wishlist"
  | "settings"
  | "profile"
  | "feedback"
  | "detail-tiket";

type UserNavbarProps = {
  activePage?: ActiveNavPage;
  extraRightAction?: ReactNode;
};

export default function UserNavbar({ extraRightAction }: UserNavbarProps) {
  return <VisitorHeader extraRightAction={extraRightAction} />;
}
