import { Suspense } from "react";
import type { Metadata } from "next";
import {
  Playfair_Display,
  Plus_Jakarta_Sans,
  JetBrains_Mono,
} from "next/font/google";
import "./globals.css";
import StorageSync from "@/components/layout/StorageSync";
import SessionSync from "@/components/SessionSync";
import { RouteProgressLoader } from "@/components/layout/RouteProgressLoader";

const playfairDisplay = Playfair_Display({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  style: ["normal", "italic"],
});

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: {
    template: "%s | Concert-Go",
    default: "Concert-Go — Kurasi & Tiket Konser Musik Intim",
  },
  description:
    "Platform pemesanan tiket konser dan pertunjukan musik terkurasi di Indonesia secara mudah, transparan, dan resmi.",
  icons: {
    icon: "/image/Logo.png",
    apple: "/image/Logo.png",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="id"
      data-scroll-behavior="smooth"
      className={`${playfairDisplay.variable} ${plusJakartaSans.variable} ${jetbrainsMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col">
        <Suspense fallback={null}>
          <RouteProgressLoader />
        </Suspense>
        <SessionSync />
        <StorageSync />
        {children}
      </body>
    </html>
  );
}
