"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Play, CheckCircle2, XCircle, Plus, Trash2 } from "lucide-react";
import { useAuth } from "./AuthProvider";
import type { Anime, AnimeStatus } from "@/types/anime";

const STATUS_META: Record<
  AnimeStatus,
  { label: string; Icon: typeof Play }
> = {
  watching: {
    label: "Assistindo",
    Icon: Play,
  },
  completed: {
    label: "Completado",
    Icon: CheckCircle2,
  },
  dropped: {
    label: "Dropado",
    Icon: XCircle,
  },
};

interface AnimeCardProps {
  anime: Anime;
  currentStatus?: AnimeStatus;
}

export function AnimeCard({ anime, currentStatus }: AnimeCardProps) {
  const { isGuest, setAnimeStatus } = useAuth();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const primaryTitle =
    anime.titleEnglish?.trim() || anime.titleJapanese?.trim() || "Sem título";
  const secondaryTitle =
    anime.titleJapanese?.trim() &&
    anime.titleJapanese.trim() !== primaryTitle
      ? anime.titleJapanese.trim()
      : anime.studio || "";

  const handleSelectStatus = async (status: AnimeStatus | null) => {
    setMenuOpen(false);
    if (isGuest) {
      router.push("/login");
      return;
    }
    setSaving(true);
    try {
      await setAnimeStatus(anime, status);
    } catch (err) {
      console.error("Erro ao salvar status:", err);
    } finally {
      setSaving(false);
    }
  };

  const statusInfo = currentStatus ? STATUS_META[currentStatus] : null;

  const cacheAnimeForDetail = () => {
    try {
      sessionStorage.setItem(`anime_preview_${anime.malId}`, JSON.stringify(anime));
    } catch {
      // ignore storage quota errors
    }
  };

  return (
    <div className="group relative flex flex-col">
      <Link
        href={`/anime/${anime.malId}`}
        onClick={cacheAnimeForDetail}
        className="relative aspect-[2/3] w-full overflow-hidden rounded-2xl bg-[#13161D] block"
      >
        {anime.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={anime.imageUrl}
            alt={primaryTitle}
            loading="lazy"
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center p-3 text-center text-xs text-[#8B92A0]">
            Sem imagem
          </div>
        )}

        {statusInfo && (
          <span className="absolute right-2 top-2 rounded-md bg-[#12141A]/80 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur-sm">
            {statusInfo.label}
          </span>
        )}
      </Link>

      <div className="absolute left-2 top-2 z-10">
        <button
          type="button"
          disabled={saving}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setMenuOpen((prev) => !prev);
          }}
          title="Alterar status"
          className={`flex h-7 w-7 items-center justify-center rounded-full bg-[#12141A]/75 text-white/90 backdrop-blur-sm transition hover:border hover:border-[#4ADE80]/70 hover:text-[#4ADE80] ${
            menuOpen ? "opacity-100" : "opacity-0 group-hover:opacity-100 focus:opacity-100"
          }`}
        >
          <Plus
            className={`h-4 w-4 transition-transform ${menuOpen ? "rotate-45" : ""}`}
          />
        </button>

        {menuOpen && (
          <div className="absolute left-0 top-8 z-20 w-36 overflow-hidden rounded-xl border border-[#232732] bg-[#141720] py-1 shadow-xl">
            {(["watching", "completed", "dropped"] as AnimeStatus[]).map(
              (st) => {
                const meta = STATUS_META[st];
                const active = currentStatus === st;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => void handleSelectStatus(st)}
                    className={`flex w-full items-center gap-2 px-3 py-2 text-left text-xs transition hover:bg-[#1E222E] ${
                      active ? "font-semibold text-[#4ADE80]" : "text-white"
                    }`}
                  >
                    <meta.Icon className="h-3.5 w-3.5" />
                    {meta.label}
                  </button>
                );
              }
            )}
            {currentStatus && (
              <button
                type="button"
                onClick={() => void handleSelectStatus(null)}
                className="flex w-full items-center gap-2 border-t border-[#232732] px-3 py-2 text-left text-xs text-[#EF4444] transition hover:bg-[#1E222E]"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remover
              </button>
            )}
          </div>
        )}
      </div>

      <Link
        href={`/anime/${anime.malId}`}
        onClick={cacheAnimeForDetail}
        className="mt-2 space-y-0.5 px-0.5 block"
      >
        <h3 className="truncate text-sm font-bold leading-snug text-white group-hover:text-[#4ADE80] transition">
          {primaryTitle}
        </h3>
        {secondaryTitle && (
          <p className="truncate text-xs text-[#8B92A0]">{secondaryTitle}</p>
        )}
      </Link>
    </div>
  );
}
