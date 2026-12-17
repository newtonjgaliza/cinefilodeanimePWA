"use client";

import Image from "next/image";
import { useEffect, useSyncExternalStore } from "react";
import { Play, X } from "lucide-react";

const GOOGLE_PLAY_URL =
  "https://play.google.com/store/apps/details?id=com.newtongaliza.cinefilodeanime&pcampaignid=web_share";
const STORAGE_KEY = "cianime_promo_modal_dismissed_at";
const COOLDOWN_MS = 36 * 60 * 60 * 1000; // 36 horas
const MODAL_CHANGE_EVENT = "cianime-promo-modal-change";

function subscribe(callback: () => void) {
  window.addEventListener(MODAL_CHANGE_EVENT, callback);
  return () => window.removeEventListener(MODAL_CHANGE_EVENT, callback);
}

function getSnapshot() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return true;
    const dismissedAt = Number(raw);
    if (Number.isNaN(dismissedAt)) return true;
    return Date.now() - dismissedAt >= COOLDOWN_MS;
  } catch {
    return true;
  }
}

function getServerSnapshot() {
  return false;
}

function dismissModal() {
  try {
    localStorage.setItem(STORAGE_KEY, String(Date.now()));
  } catch {
    // Ignore storage errors in restricted contexts
  }
  window.dispatchEvent(new Event(MODAL_CHANGE_EVENT));
}

export function AppPromoModal() {
  const isOpen = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        dismissModal();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  if (!isOpen) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={dismissModal}
      role="dialog"
      aria-modal="true"
      aria-labelledby="app-promo-modal-title"
    >
      <div
        className="relative flex max-h-[92vh] w-full max-w-sm flex-col overflow-hidden rounded-2xl border border-[#232732] bg-[#0c0e13] shadow-[0_24px_60px_rgba(0,0,0,0.85)]"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          onClick={dismissModal}
          aria-label="Fechar modal"
          className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-black/60 text-white/90 backdrop-blur-md transition hover:bg-black/85 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="no-scrollbar overflow-y-auto">
          <div className="w-full bg-[#0c0e13]">
            <Image
              src="/splash-screen.jpeg"
              alt="Cinéfilo de Anime — Seu guia definitivo para o cinema de anime."
              width={720}
              height={1280}
              priority
              className="h-auto max-h-[56vh] w-full object-contain"
            />
          </div>

          <div className="border-t border-[#22C55E]/20 bg-gradient-to-b from-[#0E1116] via-[#0c1612] to-[#08120d] px-5 py-5 text-center">
            <h2
              id="app-promo-modal-title"
              className="text-base font-bold leading-snug text-white sm:text-lg"
            >
              Pronto para elevar seu nível Otaku?
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-300">
              Instale o CiAnime agora mesmo no seu dispositivo Android e comece a
              catalogar sua biblioteca com o melhor design.
            </p>

            <a
              href={GOOGLE_PLAY_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center gap-3 rounded-xl border border-white/15 bg-[#12161f] px-4 py-2.5 text-left transition hover:border-[#22C55E]/60 hover:bg-[#171d29]"
            >
              <Play className="h-5 w-5 fill-[#4ADE80] text-[#4ADE80]" />
              <div className="flex flex-col">
                <span className="text-[10px] leading-none text-zinc-400">
                  Disponível no
                </span>
                <span className="mt-0.5 text-sm font-semibold leading-tight text-white">
                  Google Play
                </span>
              </div>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
