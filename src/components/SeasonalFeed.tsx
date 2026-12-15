"use client";

import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { ChevronDown, RefreshCw } from "lucide-react";
import { useAuth } from "./AuthProvider";
import { AnimeCard } from "./AnimeCard";
import { AdBanner } from "./AdBanner";
import type { Anime, AnimeStatus, SeasonName, SeasonOption } from "@/types/anime";

const SEASON_ORDER: SeasonName[] = ["winter", "spring", "summer", "fall"];
const SEASON_LABELS: Record<SeasonName, string> = {
  winter: "Inverno",
  spring: "Primavera",
  summer: "Verão",
  fall: "Outono",
};

const CATEGORY_TITLES: Record<string, string> = {
  TV_NEW: "Novos da Temporada (TV)",
  CONTINUING: "Em Continuação",
  ONA: "ONA (Web)",
  OVA: "OVA",
  MOVIE: "Filmes",
  SPECIAL: "Especiais",
  HENTAI: "Hentai (+18)",
};

const CATEGORY_ORDER = [
  "TV_NEW",
  "CONTINUING",
  "ONA",
  "OVA",
  "MOVIE",
  "SPECIAL",
  "HENTAI",
];

function generateSeasons(): SeasonOption[] {
  const now = new Date();
  const currentYear = now.getFullYear();
  const month = now.getMonth() + 1;

  let currentSeason: SeasonName = "fall";
  if (month >= 1 && month <= 3) currentSeason = "winter";
  else if (month >= 4 && month <= 6) currentSeason = "spring";
  else if (month >= 7 && month <= 9) currentSeason = "summer";

  const currentIdx = SEASON_ORDER.indexOf(currentSeason);
  const list: SeasonOption[] = [];

  for (let i = -20; i <= 4; i++) {
    let idx = currentIdx + i;
    let yearOffset = 0;
    while (idx < 0) {
      idx += 4;
      yearOffset -= 1;
    }
    while (idx > 3) {
      idx -= 4;
      yearOffset += 1;
    }
    const season = SEASON_ORDER[idx];
    const year = currentYear + yearOffset;
    list.push({
      label: `${SEASON_LABELS[season]} ${year}`,
      season,
      year,
      isCurrent: i === 0,
    });
  }
  return list;
}

function getSeasonStartDate(year: number, season: SeasonName): Date {
  switch (season) {
    case "winter":
      return new Date(year, 0, 1);
    case "spring":
      return new Date(year, 3, 1);
    case "summer":
      return new Date(year, 6, 1);
    case "fall":
      return new Date(year, 9, 1);
  }
}

function categorizeAnimes(
  animes: Anime[],
  year: number,
  season: SeasonName
): Record<string, Anime[]> {
  const seasonStart = getSeasonStartDate(year, season);
  const categories: Record<string, Anime[]> = {
    TV_NEW: [],
    CONTINUING: [],
    ONA: [],
    OVA: [],
    MOVIE: [],
    SPECIAL: [],
    HENTAI: [],
  };

  for (const anime of animes) {
    if (anime.isHentai) {
      categories.HENTAI.push(anime);
      continue;
    }

    const typeLower = (anime.type ?? "").toLowerCase();
    if (typeLower === "tv") {
      if (!anime.startDate) {
        categories.TV_NEW.push(anime);
      } else {
        const start = new Date(anime.startDate);
        if (Number.isNaN(start.getTime()) || start >= seasonStart) {
          categories.TV_NEW.push(anime);
        } else {
          categories.CONTINUING.push(anime);
        }
      }
    } else if (typeLower === "ona") {
      categories.ONA.push(anime);
    } else if (typeLower === "ova") {
      categories.OVA.push(anime);
    } else if (typeLower === "movie") {
      categories.MOVIE.push(anime);
    } else if (typeLower === "special" || typeLower === "tv_special") {
      categories.SPECIAL.push(anime);
    } else {
      categories.TV_NEW.push(anime);
    }
  }

  return categories;
}

interface SeasonalFeedProps {
  searchQuery: string;
}

export function SeasonalFeed({ searchQuery }: SeasonalFeedProps) {
  const { userAnimesStatus, userAnimes, isGuest } = useAuth();
  const seasons = useMemo(() => generateSeasons(), []);
  const defaultIdx = useMemo(() => {
    const idx = seasons.findIndex((s) => s.isCurrent);
    return idx >= 0 ? idx : 20;
  }, [seasons]);

  const [selectedSeasonIdx, setSelectedSeasonIdx] = useState(defaultIdx);
  const [filterStatus, setFilterStatus] = useState<"all" | AnimeStatus>("all");
  const [animes, setAnimes] = useState<Anime[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({
    TV_NEW: true,
    CONTINUING: false,
    ONA: false,
    OVA: false,
    MOVIE: false,
    SPECIAL: false,
    HENTAI: false,
  });

  const activeSeasonRef = useRef<HTMLButtonElement | null>(null);

  const selectedSeason = seasons[selectedSeasonIdx];

  const fetchAnimes = useCallback(
    async (endpoint: string) => {
      const res = await fetch(endpoint);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as { animes?: Anime[] };
      return json.animes ?? [];
    },
    []
  );

  const currentEndpoint = searchQuery
    ? `/api/anime/search?q=${encodeURIComponent(searchQuery)}`
    : `/api/anime/seasonal?year=${selectedSeason.year}&season=${selectedSeason.season}`;

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchAnimes(currentEndpoint);
      setAnimes(list);
    } catch {
      setError(
        "Erro ao carregar animes. A API do MAL/Jikan pode estar congestionada. Tente novamente."
      );
    } finally {
      setLoading(false);
    }
  }, [currentEndpoint, fetchAnimes]);

  useEffect(() => {
    let cancelled = false;
    fetchAnimes(currentEndpoint)
      .then((list) => {
        if (!cancelled) {
          setAnimes(list);
          setError(null);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError(
            "Erro ao carregar animes. A API do MAL/Jikan pode estar congestionada. Tente novamente."
          );
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [currentEndpoint, fetchAnimes]);

  useEffect(() => {
    activeSeasonRef.current?.scrollIntoView({
      behavior: "smooth",
      inline: "center",
      block: "nearest",
    });
  }, [selectedSeasonIdx]);

  const statusCounts = useMemo(() => {
    const counts = { watching: 0, completed: 0, dropped: 0 };
    for (const a of userAnimes) {
      counts[a.status] += 1;
    }
    return counts;
  }, [userAnimes]);

  const savedFilteredAnimes = useMemo(() => {
    if (filterStatus === "all") return [];
    return userAnimes
      .filter((a) => a.status === filterStatus)
      .sort((a, b) => {
        const titleA = a.titleEnglish || a.titleJapanese || "";
        const titleB = b.titleEnglish || b.titleJapanese || "";
        return titleA.localeCompare(titleB);
      });
  }, [userAnimes, filterStatus]);

  const filteredAnimes = useMemo(() => {
    if (filterStatus === "all") return animes;
    return animes.filter((a) => userAnimesStatus[a.malId] === filterStatus);
  }, [animes, filterStatus, userAnimesStatus]);

  const categorized = useMemo(() => {
    if (searchQuery || filterStatus !== "all") return null;
    return categorizeAnimes(
      filteredAnimes,
      selectedSeason.year,
      selectedSeason.season
    );
  }, [filteredAnimes, filterStatus, searchQuery, selectedSeason.year, selectedSeason.season]);

  const toggleCategory = (key: string) => {
    setExpanded((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6">
      {!searchQuery && filterStatus === "all" && (
        <div className="no-scrollbar mb-4 flex gap-2 overflow-x-auto pb-2">
          {seasons.map((s, idx) => {
            const active = idx === selectedSeasonIdx;
            return (
              <button
                key={`${s.year}-${s.season}`}
                ref={active ? activeSeasonRef : null}
                type="button"
                onClick={() => setSelectedSeasonIdx(idx)}
                className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  active
                    ? "bg-amber-400 text-zinc-950 shadow-sm shadow-amber-500/20"
                    : "border border-zinc-800 bg-zinc-900/70 text-zinc-300 hover:border-zinc-700 hover:text-white"
                }`}
              >
                {s.label}
                {s.isCurrent && !active && " •"}
              </button>
            );
          })}
        </div>
      )}

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: "all", label: "Todos" },
              {
                id: "watching",
                label:
                  statusCounts.watching > 0
                    ? `Assistindo (${statusCounts.watching})`
                    : "Assistindo",
              },
              {
                id: "completed",
                label:
                  statusCounts.completed > 0
                    ? `Completado (${statusCounts.completed})`
                    : "Completado",
              },
              {
                id: "dropped",
                label:
                  statusCounts.dropped > 0
                    ? `Dropado (${statusCounts.dropped})`
                    : "Dropado",
              },
            ] as const
          ).map((pill) => (
            <button
              key={pill.id}
              type="button"
              onClick={() => setFilterStatus(pill.id)}
              className={`rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                filterStatus === pill.id
                  ? "bg-zinc-100 text-zinc-950"
                  : "border border-zinc-800 bg-zinc-900/60 text-zinc-400 hover:text-zinc-200"
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => void loadData()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900/70 px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-zinc-700 hover:text-white disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Atualizar
        </button>
      </div>

      <AdBanner slotId={process.env.NEXT_PUBLIC_ADSENSE_HOME_SLOT} />

      {loading ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {Array.from({ length: 12 }).map((_, i) => (
            <div
              key={i}
              className="aspect-[2/3] animate-pulse rounded-2xl bg-zinc-900"
            />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6 text-center">
          <p className="text-sm text-rose-200">{error}</p>
          <button
            type="button"
            onClick={() => void loadData()}
            className="mt-3 rounded-xl bg-rose-500 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-400"
          >
            Tentar novamente
          </button>
        </div>
      ) : searchQuery ? (
        <div>
          <h2 className="mb-4 text-base font-bold text-white">
            Resultados para &ldquo;{searchQuery}&rdquo; ({filteredAnimes.length})
          </h2>
          {filteredAnimes.length === 0 ? (
            <p className="text-sm text-zinc-400">Nenhum anime encontrado.</p>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
              {filteredAnimes.map((anime) => (
                <AnimeCard
                  key={anime.malId}
                  anime={anime}
                  currentStatus={userAnimesStatus[anime.malId]}
                />
              ))}
            </div>
          )}
        </div>
      ) : filterStatus !== "all" ? (
        <div>
          <h2 className="mb-4 text-base font-bold text-white">
            Minha Lista —{" "}
            {filterStatus === "watching"
              ? "Assistindo"
              : filterStatus === "completed"
                ? "Completado"
                : "Dropado"}{" "}
            ({savedFilteredAnimes.length})
          </h2>
          {isGuest ? (
            <p className="text-sm text-zinc-400">
              Faça login para visualizar sua lista sincronizada.
            </p>
          ) : savedFilteredAnimes.length === 0 ? (
            <p className="text-sm text-zinc-400">
              Nenhum anime marcado com este status ainda.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
              {savedFilteredAnimes.map((anime) => (
                <AnimeCard
                  key={anime.malId}
                  anime={anime}
                  currentStatus={anime.status}
                />
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {CATEGORY_ORDER.map((catKey) => {
            const list = categorized?.[catKey] ?? [];
            if (list.length === 0) return null;
            const isOpen = expanded[catKey] ?? false;

            return (
              <section
                key={catKey}
                className="rounded-2xl border border-zinc-800/60 bg-zinc-900/20 p-4"
              >
                <button
                  type="button"
                  onClick={() => toggleCategory(catKey)}
                  className="flex w-full items-center justify-between text-left"
                >
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-bold text-white sm:text-base">
                      {CATEGORY_TITLES[catKey]}
                    </h2>
                    <span className="rounded-full bg-zinc-800 px-2 py-0.5 text-xs font-medium text-zinc-300">
                      {list.length}
                    </span>
                  </div>
                  <ChevronDown
                    className={`h-4 w-4 text-zinc-400 transition-transform ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {isOpen && (
                  <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                    {list.map((anime) => (
                      <AnimeCard
                        key={anime.malId}
                        anime={anime}
                        currentStatus={userAnimesStatus[anime.malId]}
                      />
                    ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
