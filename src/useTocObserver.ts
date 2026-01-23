import { useEffect, useRef, useState } from "react";

interface UseTocObserverOptions {
  topMargin?: number;
  bottomMargin?: number;
  thresholds?: number[];
}

/**
 * Custom hook to observe visibility of TOC target elements using IntersectionObserver
 * @param ids - Array of element IDs to observe
 * @param options - Configuration for the observer (margins and thresholds)
 * @returns Set of currently visible element IDs
 */
export function useTocObserver(
  ids: string[],
  options: UseTocObserverOptions = {},
) {
  const {
    topMargin = 0.1,
    bottomMargin = 0.2,
    thresholds = [0, 0.1, 0.5, 1.0],
  } = options;

  const [activeIds, setActiveIds] = useState<Set<string>>(new Set());
  const observerRef = useRef<IntersectionObserver | undefined>(undefined);

  useEffect(() => {
    // Calculate root margins
    const rootMarginTop = `-${topMargin * 100}%`;
    const rootMarginBottom = `-${bottomMargin * 100}%`;

    // Create intersection observer
    observerRef.current = new IntersectionObserver(
      (entries) => {
        setActiveIds((prevActiveIds) => {
          const newActiveIds = new Set(prevActiveIds);
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              newActiveIds.add(entry.target.id);
            } else {
              newActiveIds.delete(entry.target.id);
            }
          });
          return newActiveIds;
        });
      },
      {
        rootMargin: `${rootMarginTop} 0px ${rootMarginBottom} 0px`,
        threshold: thresholds,
      },
    );

    // Observe all elements with the given IDs
    ids.forEach((id) => {
      const element = document.getElementById(id);
      if (element && observerRef.current) {
        observerRef.current.observe(element);
      }
    });

    // Cleanup
    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
    };
  }, [ids, topMargin, bottomMargin, thresholds]);

  return activeIds;
}
