"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePlatformReady } from "@/lib/store/platformStore";
import {
  computeAverageSiteRating,
  DEFAULT_BOTTOM_ROW_REVIEWS,
  DEFAULT_TOP_ROW_REVIEWS,
  useSiteReviewsStore,
  type SatisfactionReview,
} from "@/lib/store/siteReviews";

function getInitials(name: string) {
  return name
    .split(" ")
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("");
}

type MarqueeRowProps = {
  items: SatisfactionReview[];
  direction: "left" | "right";
  paused: boolean;
  speedPxPerSec: number;
  nudgeSignal: { id: number; delta: number } | null;
  rowLabel: string;
  rowPosition: "top" | "bottom";
};

function MarqueeRow({
  items,
  direction,
  paused,
  speedPxPerSec,
  nudgeSignal,
  rowLabel,
  rowPosition,
}: MarqueeRowProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const offsetRef = useRef<number>(0);
  const halfWidthRef = useRef<number>(0);
  const boostRef = useRef<number>(0);
  const hoveredRef = useRef<boolean>(false);
  const draggingRef = useRef<boolean>(false);
  const dragDistanceRef = useRef<number>(0);
  const lastPointerXRef = useRef<number>(0);
  const directionRef = useRef<"left" | "right">(direction);
  const pausedRef = useRef<boolean>(paused);
  const [isDragging, setIsDragging] = useState(false);
  const [activeCardKey, setActiveCardKey] = useState<string | null>(null);

  useEffect(() => {
    directionRef.current = direction;
  }, [direction]);

  useEffect(() => {
    pausedRef.current = paused || activeCardKey !== null;
  }, [paused, activeCardKey]);

  useEffect(() => {
    if (!nudgeSignal) return;
    boostRef.current += nudgeSignal.delta;
  }, [nudgeSignal]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const measure = () => {
      const half = track.scrollWidth / 2;
      if (half > 0) {
        if (halfWidthRef.current === 0 && directionRef.current === "right") {
          offsetRef.current = -half / 2;
        }
        halfWidthRef.current = half;
      }
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(track);

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    let rafId = 0;
    let lastTime = performance.now();

    const normalize = (value: number, half: number) => {
      if (half <= 0) return value;
      let next = value;
      while (next <= -half) next += half;
      while (next > 0) next -= half;
      return next;
    };

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const half = halfWidthRef.current;
      if (half > 0) {
        if (!draggingRef.current) {
          if (!pausedRef.current && !hoveredRef.current && !reducedMotion) {
            const dirSign = directionRef.current === "left" ? -1 : 1;
            offsetRef.current += dirSign * speedPxPerSec * dt;
          }

          if (Math.abs(boostRef.current) > 0.25) {
            const step = boostRef.current * 0.14;
            offsetRef.current += step;
            boostRef.current -= step;
          } else {
            boostRef.current = 0;
          }
        }

        offsetRef.current = normalize(offsetRef.current, half);
        track.style.transform = `translate3d(${offsetRef.current}px, 0, 0)`;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [speedPxPerSec]);

  return (
    <div
      className={`cg-marquee-viewport cg-marquee-viewport-${rowPosition} ${
        isDragging ? "is-dragging" : ""
      } ${activeCardKey ? "has-active-card" : ""}`}
      role="region"
      aria-label={rowLabel}
      onMouseEnter={() => {
        hoveredRef.current = true;
      }}
      onMouseLeave={() => {
        hoveredRef.current = false;
        setActiveCardKey(null);
      }}
      onPointerDown={(e) => {
        draggingRef.current = true;
        dragDistanceRef.current = 0;
        lastPointerXRef.current = e.clientX;
      }}
      onPointerMove={(e) => {
        if (!draggingRef.current) return;
        const dx = e.clientX - lastPointerXRef.current;
        lastPointerXRef.current = e.clientX;
        dragDistanceRef.current += Math.abs(dx);
        if (dragDistanceRef.current > 6 && !isDragging) {
          setIsDragging(true);
          setActiveCardKey(null);
          if (!e.currentTarget.hasPointerCapture(e.pointerId)) {
            e.currentTarget.setPointerCapture(e.pointerId);
          }
        }
        if (dragDistanceRef.current > 6) {
          offsetRef.current += dx;
        }
      }}
      onPointerUp={(e) => {
        if (!draggingRef.current) return;
        draggingRef.current = false;
        setIsDragging(false);
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      }}
      onPointerCancel={() => {
        draggingRef.current = false;
        setIsDragging(false);
      }}
    >
      <div ref={trackRef} className="cg-marquee-track">
        {[0, 1].map((dupIndex) => (
          <div
            key={dupIndex}
            className="cg-marquee-group"
            aria-hidden={dupIndex === 1}
          >
            {items.map((review) => {
              const cardKey = `${dupIndex}-${review.id}`;
              const isActive = activeCardKey === cardKey;
              return (
                <div
                  key={cardKey}
                  className={`cg-review-slot ${isActive ? "is-active" : ""}`}
                  onMouseEnter={() => {
                    if (!isDragging) setActiveCardKey(cardKey);
                  }}
                  onMouseLeave={() => {
                    setActiveCardKey((prev) =>
                      prev === cardKey ? null : prev,
                    );
                  }}
                >
                  <article
                    tabIndex={dupIndex === 0 ? 0 : -1}
                    data-expanded={isActive ? "true" : "false"}
                    className={`cg-review-card cg-review-${review.variant}`}
                    onFocus={() => {
                      if (!isDragging) setActiveCardKey(cardKey);
                    }}
                    onBlur={() => {
                      setActiveCardKey((prev) =>
                        prev === cardKey ? null : prev,
                      );
                    }}
                    onClick={() => {
                      if (dragDistanceRef.current > 6) return;
                      setActiveCardKey((prev) =>
                        prev === cardKey ? null : cardKey,
                      );
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Escape") {
                        setActiveCardKey(null);
                        e.currentTarget.blur();
                      }
                    }}
                  >
                    <div className="cg-review-top">
                      <div
                        className="cg-review-stars"
                        aria-label={`Rating ${review.rating} dari 5`}
                      >
                        {"★".repeat(review.rating)}
                        {review.rating < 5 && (
                          <span style={{ opacity: 0.3 }}>
                            {"★".repeat(5 - review.rating)}
                          </span>
                        )}
                      </div>
                      <span className="cg-review-pill cg-review-pill-reveal">
                        {review.highlight}
                      </span>
                    </div>

                    <p className="cg-review-quote">
                      &ldquo;{review.quote}&rdquo;
                    </p>

                    <div className="cg-review-detail-wrap">
                      <div className="cg-review-detail-inner">
                        <div className="cg-review-detail-box">
                          <p className="cg-review-detail-note">
                            {review.detail}
                          </p>
                          <div className="cg-review-detail-meta">
                            <span className="cg-review-meta-chip">
                              {review.concert}
                            </span>
                            <span className="cg-review-meta-chip">
                              {review.zone} • {review.dateLabel}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="cg-review-author">
                      <span className="cg-review-avatar" aria-hidden="true">
                        {getInitials(review.name)}
                      </span>
                      <div className="cg-review-author-info">
                        <strong>{review.name}</strong>
                        <small>
                          {review.role} • {review.city}
                        </small>
                      </div>
                    </div>
                  </article>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

export function SatisfactionMarquee() {
  const ready = usePlatformReady();
  const storedUserReviews = useSiteReviewsStore((s) => s.userReviews);
  const userReviews = useMemo(
    () => (ready ? storedUserReviews : []),
    [ready, storedUserReviews],
  );

  const topRowItems = useMemo(() => {
    const evenUserReviews = userReviews.filter((_, idx) => idx % 2 === 0);
    return [...evenUserReviews, ...DEFAULT_TOP_ROW_REVIEWS];
  }, [userReviews]);

  const bottomRowItems = useMemo(() => {
    const oddUserReviews = userReviews.filter((_, idx) => idx % 2 === 1);
    return [...oddUserReviews, ...DEFAULT_BOTTOM_ROW_REVIEWS];
  }, [userReviews]);

  const averageRating = useMemo(
    () => computeAverageSiteRating(userReviews),
    [userReviews],
  );

  return (
    <section
      className="cg-section cg-reviews-section"
      id="komentar"
      aria-labelledby="komentarHeading"
    >
      <div className="cg-container">
        <div className="cg-section-header cg-reviews-header">
          <div>
            <h2 id="komentarHeading" className="cg-section-title">
              Komentar &amp; Pengalaman Pengguna
            </h2>
            <p className="cg-section-desc" style={{ marginTop: "0.45rem" }}>
              Cerita nyata dari para penikmat konser yang memesan tiket melalui
              website Concert-Go. Arahkan kursor ke kartu untuk memperbesar dan
              melihat detailnya, atau geser ke kiri dan kanan.
            </p>
          </div>

          <div className="cg-reviews-controls-wrap">
            <div className="cg-rating-summary">
              <span className="cg-rating-score">{averageRating}</span>
              <div>
                <div className="cg-review-stars" aria-hidden="true">
                  ★★★★★
                </div>
                <small>
                  Kepuasan pengguna website
                  {userReviews.length > 0
                    ? ` · +${userReviews.length} ulasan terbaru`
                    : ""}
                </small>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="cg-marquee-stack">
        <MarqueeRow
          items={topRowItems}
          direction="left"
          paused={false}
          speedPxPerSec={38}
          nudgeSignal={null}
          rowLabel="Baris atas komentar kepuasan pengguna"
          rowPosition="top"
        />
        <MarqueeRow
          items={bottomRowItems}
          direction="right"
          paused={false}
          speedPxPerSec={34}
          nudgeSignal={null}
          rowLabel="Baris bawah komentar kepuasan pengguna"
          rowPosition="bottom"
        />
      </div>
    </section>
  );
}
