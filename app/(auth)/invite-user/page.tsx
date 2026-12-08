import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import InviteUserForm from "@/components/InviteUserForm";
import { VisitorHeader } from "@/components/layout/VisitorHeader";
import SiteFooter from "@/components/SiteFooter";

export default function InviteUserPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-cream-primary)] text-[var(--brown-espresso)]">
      <VisitorHeader />
      <main className="cg-container flex-1 py-10">
        <div className="mx-auto max-w-2xl space-y-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--brown-mocha)] transition hover:text-[var(--accent-terracotta)]"
          >
            <ArrowLeft size={15} /> Kembali ke Beranda
          </Link>
          <InviteUserForm />
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
