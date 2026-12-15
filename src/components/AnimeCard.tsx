"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Play, CheckCircle2, XCircle, Plus, Trash2 } from "lucide-react";
import { useAuth } from "./AuthProvider";
import type { Anime, AnimeStatus } from "@/types/anime";

const STATUS_META: Record<
  AnimeStatus,
  { label: string; colorClass: string; Icon: typeof Play }
> = {
  watching: {
    label: "Assistindo",
    colorClass: "bg-sky-500/90 text-white",
    Icon: Play,
  },
  completed: {
    label: "Completado",
    colorClass: "bg-emerald-500/90 text-white",
    Icon: CheckCircle2,
  },
  dropped: {
    label: "Dropado",
    colorClass: "bg-rose-500/90 text-white",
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

  const displayTitle =
    anime.titleEnglish?.trim() || anime.titleJapanese?.trim() || "Sem título";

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

  return (
    <div className="group relative flex flex-col overflow-hidden rounded-2xl border border-zinc-800/80 bg-[#161822] transition hover:border-amber-400/40">
      <div className="relative aspect-[2/3] w-full overflow-hidden bg-zinc-900">
        {anime.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={anime.imageUrl}
            alt={displayTitle}
            loading="lazy"
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center p-3 text-center text-xs text-zinc-500">
            Sem imagem
          </div>
        )}

        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#161822] via-[#161822]/40 to-transparent" />

        {statusInfo && (
          <span
            className={`absolute left-2 top-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold shadow-md backdrop-blur-sm ${statusInfo.colorClass}`}
          >
            <statusInfo.Icon className="h-3 w-3" />
            {statusInfo.label}
          </span>
        )}

        <div className="absolute right-2 top-2">
          <button
            type="button"
            disabled={saving}
            onClick={() => setMenuOpen((prev) => !prev)}
            title="Alterar status"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-black/70 text-white backdrop-blur-md transition hover:border-amber-400/70 hover:bg-black/90"
          >
            <Plus
              className={`h-4 w-4 transition-transform ${menuOpen ? "rotate-45" : ""}`}
            />
          </button>

          {menuOpen && (
            <div className="absolute right-0 top-9 z-20 w-36 overflow-hidden rounded-xl border border-zinc-700/80 bg-[#1b1e2b] py-1 shadow-xl">
              {(["watching", "completed", "dropped"] as AnimeStatus[]).map(
                (st) => {
                  const meta = STATUS_META[st];
                  const active = currentStatus === st;
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => void handleSelectStatus(st)}
                      className={`flex w-full items-center gap-2 px-3 py-2 text-left text-xs transition hover:bg-zinc-800 ${
                        active ? "font-semibold text-amber-300" : "text-zinc-200"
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
                  className="flex w-full items-center gap-2 border-t border-zinc-800 px-3 py-2 text-left text-xs text-rose-400 transition hover:bg-zinc-800"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remover
                </button>
              )}
            </div>
          )}
        </div>

        {anime.episodes && (
          <span className="absolute bottom-2 right-2 rounded-md bg-black/70 px-1.5 py-0.5 text-[10px] font-medium text-zinc-200 backdrop-blur-sm">
            {anime.episodes} eps
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col justify-between gap-1 p-2.5">
        <h3 className="line-clamp-2 text-xs font-semibold leading-snug text-zinc-100">
          {displayTitle}
        </h3>
        {anime.studio && (
          <p className="truncate text-[11px] text-zinc-400">{anime.studio}</p>
        )}
      </div>
    </div>
  );
}
