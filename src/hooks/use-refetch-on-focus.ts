import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";

/**
 * Calls `refetch` whenever the browser tab regains visibility
 * OR whenever React Router navigates back to this route.
 * Includes a 2-second debounce to avoid rapid re-fetches.
 */
export function useRefetchOnFocus(refetch: () => void) {
  const location = useLocation();
  const lastFetch = useRef(0);

  const debouncedRefetch = () => {
    const now = Date.now();
    if (now - lastFetch.current < 2000) return;
    lastFetch.current = now;
    refetch();
  };

  // Re-fetch when the route changes back to this page
  useEffect(() => {
    debouncedRefetch();
  }, [location.pathname]);

  // Re-fetch when the browser tab becomes visible again
  useEffect(() => {
    const handler = () => {
      if (document.visibilityState === "visible") {
        debouncedRefetch();
      }
    };
    document.addEventListener("visibilitychange", handler);
    return () => document.removeEventListener("visibilitychange", handler);
  }, []);
}
