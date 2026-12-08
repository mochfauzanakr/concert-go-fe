"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  FEATURED_HERO_CONCERTS,
  formatIDR,
  type CuratedConcert,
} from "@/lib/curatedConcerts";

export function HeroTicketSlider({
  onSelectConcert,
  concerts,
}: {
  onSelectConcert: (concertId: string) => void;
  concerts?: CuratedConcert[];
}) {
  const slides: CuratedConcert[] =
    concerts && concerts.length > 0
      ? [
          ...concerts,
          ...FEATURED_HERO_CONCERTS.filter(
            (c) => !concerts.some((live) => live.id === c.id),
          ),
        ]
      : FEATURED_HERO_CONCERTS;
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [paused, setPaused] = useState(false);
  const dragStartX = useRef<number | null>(null);

  const safeIndex = index < slides.length ? index : 0;
  const current = slides[safeIndex] || slides[0];
  const minPrice = Math.min(...current.tiers.map((t) => t.price));

  function goNext() {
    setDirection(1);
    setIndex((prev) => (prev + 1) % slides.length);
  }

  function goPrev() {
    setDirection(-1);
    setIndex((prev) => (prev - 1 + slides.length) % slides.length);
  }

  function goTo(target: number) {
    setDirection(target >= index ? 1 : -1);
    setIndex(target);
  }

  useEffect(() => {
    if (paused || slides.length <= 1) return;
    const timer = setInterval(() => {
      setDirection(1);
      setIndex((prev) => (prev + 1) % slides.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [paused, slides.length]);

  return (
    <div
      className="cg-hero-visual"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onPointerDown={(e) => {
        dragStartX.current = e.clientX;
      }}
      onPointerUp={(e) => {
        if (dragStartX.current === null) return;
        const delta = e.clientX - dragStartX.current;
        dragStartX.current = null;
        if (delta < -45) goNext();
        else if (delta > 45) goPrev();
      }}
    >
      <div className="cg-hero-frame">
        <AnimatePresence mode="wait" initial={false}>
          <motion.img
            key={current.id}
            src={current.image}
            alt={current.title}
            style={{ objectPosition: current.imagePos }}
            initial={{ opacity: 0.35, scale: 1.03 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0.35 }}
            transition={{ duration: 0.35, ease: "easeOut" }}
          />
        </AnimatePresence>
        <div className="cg-hero-frame-overlay" />

        {/* Left / Right Slide Arrows on Photo */}
        {slides.length > 1 && (
          <div className="cg-hero-slider-arrows">
            <button
              type="button"
              onClick={goPrev}
              aria-label="Konser sebelumnya"
              className="cg-hero-arrow-btn"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Konser berikutnya"
              className="cg-hero-arrow-btn"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        )}
      </div>

      <article
        className="cg-floating-card"
        aria-label="Konser pilihan"
        aria-live="polite"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={current.id}
            initial={{ opacity: 0, x: direction * 18 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: direction * -18 }}
            transition={{ duration: 0.24, ease: "easeOut" }}
          >
            <h2 className="cg-featured-title">{current.title}</h2>
            <p className="cg-featured-venue">
              {current.displayDate} · {current.venue}, {current.city}
            </p>
            <div className="cg-featured-bottom">
              <div>
                <small
                  style={{
                    display: "block",
                    fontSize: "0.72rem",
                    color: "var(--brown-mocha)",
                  }}
                >
                  Mulai dari
                </small>
                <div className="cg-price-mono">{formatIDR(minPrice)}</div>
              </div>
              <button
                type="button"
                className="cg-btn cg-btn-caramel cg-btn-sm"
                onClick={() => onSelectConcert(current.id)}
              >
                Pilih Kursi
              </button>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Slide Indicator Dots */}
        {slides.length > 1 && (
          <div
            className="cg-hero-slider-dots"
            role="tablist"
            aria-label="Pilih slide konser"
          >
            {slides.map((item, i) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={i === safeIndex}
                aria-label={`Tampilkan ${item.title}`}
                onClick={() => goTo(i)}
                className={`cg-hero-dot ${i === safeIndex ? "active" : ""}`}
              />
            ))}
          </div>
        )}
      </article>
    </div>
  );
}
