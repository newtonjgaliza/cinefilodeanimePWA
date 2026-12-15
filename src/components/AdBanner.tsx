"use client";

import { useAuth } from "./AuthProvider";

interface AdBannerProps {
  slotId?: string;
  className?: string;
}

/**
 * Mirrors Flutter's BannerAdWidget:
 * - Automatically hidden for Premium ("Plus Ultra") subscribers
 * - Ready for Google AdSense when NEXT_PUBLIC_ADSENSE_CLIENT_ID is configured
 */
export function AdBanner({ slotId, className = "" }: AdBannerProps) {
  const { isPremium, loading } = useAuth();
  const adsenseClient = process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID;

  if (loading || isPremium) {
    return null;
  }

  if (!adsenseClient || !slotId) {
    return null;
  }

  return (
    <div
      className={`mx-auto my-4 flex w-full max-w-4xl items-center justify-center overflow-hidden rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-2 text-xs text-zinc-500 ${className}`}
    >
      <ins
        className="adsbygoogle block w-full text-center"
        data-ad-client={adsenseClient}
        data-ad-slot={slotId}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </div>
  );
}
