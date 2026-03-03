import { toast } from "sonner";

let lastErrorTime = 0;
const THROTTLE_MS = 5000;

/**
 * Global handler for Supabase/network errors.
 * Throttled to avoid spamming the user with toasts.
 */
export function handleSupabaseError(error: unknown, context?: string) {
  const now = Date.now();
  if (now - lastErrorTime < THROTTLE_MS) return;
  lastErrorTime = now;

  const message = error instanceof Error ? error.message : String(error);

  // Refresh token errors → session expired
  if (message.includes("Refresh Token") || message.includes("refresh_token")) {
    toast.error("Session expired", {
      description: "Please sign in again to continue.",
      duration: 8000,
    });
    return;
  }

  // Network errors
  if (message.includes("Failed to fetch") || message.includes("NetworkError") || message.includes("ERR_NETWORK")) {
    toast.error("Connection issue", {
      description: "Check your internet connection and try again.",
      duration: 6000,
    });
    return;
  }

  // RLS / permission errors
  if (message.includes("row-level security") || message.includes("permission denied")) {
    toast.error("Access denied", {
      description: "You don't have permission for this action.",
      duration: 6000,
    });
    return;
  }

  // Generic API error
  toast.error(context || "Something went wrong", {
    description: message.length > 120 ? message.slice(0, 120) + "…" : message,
    duration: 5000,
  });
}
