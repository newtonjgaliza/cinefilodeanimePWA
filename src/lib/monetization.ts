import { doc, getDoc } from "firebase/firestore";
import { db } from "./firebase";

export interface SubscriptionState {
  isPremium: boolean;
  source: "revenuecat" | "firestore" | "none";
}

/**
 * Checks whether the current user has an active "Plus Ultra" (premium) entitlement.
 * Supports:
 * 1. RevenueCat Web / REST check via `/api/monetization/status` (using Firebase UID as app_user_id)
 * 2. Fallback read from user profile in Firestore (`isPremium` / `isAdmin`)
 */
export async function checkPremiumStatus(
  userId?: string | null
): Promise<SubscriptionState> {
  if (!userId) {
    return { isPremium: false, source: "none" };
  }

  try {
    const res = await fetch(`/api/monetization/status?uid=${encodeURIComponent(userId)}`);
    if (res.ok) {
      const data = (await res.json()) as { isPremium?: boolean };
      if (data.isPremium) {
        return { isPremium: true, source: "revenuecat" };
      }
    }
  } catch {
    // Ignore transient network errors and fall back to Firestore
  }

  try {
    const userDoc = await getDoc(doc(db, "users", userId));
    if (userDoc.exists()) {
      const data = userDoc.data();
      if (data?.isPremium === true || data?.isAdmin === true) {
        return { isPremium: true, source: "firestore" };
      }
    }
  } catch {
    // Ignore Firestore permission/network errors
  }

  return { isPremium: false, source: "none" };
}
