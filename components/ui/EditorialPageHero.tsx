"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export type HeroStatItem = {
  label: string;
  value: ReactNode;
  hint?: string;
};

export function EditorialPageHero({
  eyebrow,
  title,
  description,
  back,
  action,
  stats,
  children,
}: {
  eyebrow?: string;
  title: string;
  description: string;
  back?: { href: string; label: string };
  action?: ReactNode;
  stats?: HeroStatItem[];
  children?: ReactNode;
}) {
  return (
    <section className="cg-page-hero">
      <div className="cg-page-hero-pattern" aria-hidden="true" />
      <div className="relative z-10 space-y-5">
        {back && (
          <Link
            href={back.href}
            className="inline-flex items-center gap-2 text-xs font-semibold text-[#D4A977] transition hover:text-[#FAF6F0]"
          >
            <ArrowLeft size={15} />
            {back.label}
          </Link>
        )}

        <div className="flex flex-wrap items-end justify-between gap-5">
          <div className="min-w-0 max-w-2xl space-y-2">
            {eyebrow && (
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#D4A977]">
                {eyebrow}
              </p>
            )}
            <h1 className="break-words font-serif text-2xl font-bold leading-tight tracking-tight text-[#FAF6F0] sm:text-4xl">
              {title}
            </h1>
            <p className="text-sm leading-relaxed text-[#FAF6F0]/80 sm:text-[15px]">
              {description}
            </p>
          </div>
          {action && (
            <div className="flex flex-wrap items-center gap-2.5">{action}</div>
          )}
        </div>

        {stats && stats.length > 0 && (
          <div
            className={`grid gap-3 border-t border-[#FAF6F0]/14 pt-5 ${
              stats.length === 2
                ? "sm:grid-cols-2"
                : stats.length === 4
                  ? "grid-cols-2 lg:grid-cols-4"
                  : "sm:grid-cols-3"
            }`}
          >
            {stats.map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border border-[#D4A977]/20 bg-[#FAF6F0]/[0.06] px-4 py-3 backdrop-blur-xs"
              >
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#D4A977]">
                  {stat.label}
                </p>
                <p className="mt-1 break-words font-serif text-xl font-bold leading-tight text-[#FAF6F0] sm:text-2xl">
                  {stat.value}
                </p>
                {stat.hint && (
                  <p className="mt-0.5 text-[11px] text-[#FAF6F0]/70">
                    {stat.hint}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}

        {children}
      </div>
    </section>
  );
}
