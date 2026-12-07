"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { useAdminProfile } from "@/lib/adminProfile";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminTopbar } from "@/components/admin/AdminTopbar";
import { usePlatformReady, usePlatformStore } from "@/lib/store/platformStore";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const pathname = usePathname();
  const { profile } = useAdminProfile();
  const ready = usePlatformReady();
  const events = usePlatformStore((state) => state.events);
  const support = usePlatformStore((state) => state.support);

  const pendingApprovalCount = ready
    ? events.filter((event) => event.status === "pending").length
    : 0;
  const pendingVerifCount = ready
    ? support.filter((ticket) => ticket.status !== "resolved").length
    : 0;

  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname]);

  return (
    <div className="min-h-screen bg-[var(--bg-cream-primary)] text-[var(--brown-espresso)] lg:flex">
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-40 bg-[#2A1C14]/55 backdrop-blur-xs lg:hidden"
          />
        )}
      </AnimatePresence>

      <AdminSidebar
        activeNav={pathname}
        onSelect={() => setSidebarOpen(false)}
        open={sidebarOpen}
        pendingApprovalCount={pendingApprovalCount}
        profile={profile}
      />

      <div className="flex min-h-screen min-w-0 flex-1 flex-col lg:pl-72">
        <AdminTopbar
          onOpenSidebar={() => setSidebarOpen(true)}
          pendingVerifCount={pendingVerifCount}
          pendingApprovalCount={pendingApprovalCount}
        />

        <main className="min-w-0 flex-1 px-4 py-6 sm:px-8 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
