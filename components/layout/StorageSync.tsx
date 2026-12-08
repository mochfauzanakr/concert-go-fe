"use client";

import { useEffect } from "react";
import {
  PLATFORM_STORAGE_KEY,
  usePlatformStore,
} from "@/lib/store/platformStore";
import {
  SITE_REVIEWS_STORAGE_KEY,
  useSiteReviewsStore,
} from "@/lib/store/siteReviews";

export default function StorageSync() {
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === PLATFORM_STORAGE_KEY) {
        void usePlatformStore.persist.rehydrate();
      }
      if (event.key === SITE_REVIEWS_STORAGE_KEY) {
        void useSiteReviewsStore.persist.rehydrate();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  return null;
}
