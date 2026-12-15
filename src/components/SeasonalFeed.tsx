"use client";

import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import {
  ChevronDown,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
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

export function SeasonalFeed() {
  const { userAnimesStatus, userAnimes, isGuest } = useAuth();
  const seasons = useMemo(() => generateSeasons(), []);
  const defaultIdx = useMemo(() => {
    const idx = seasons.findIndex((s) => s.isCurrent);
    return idx >= 0 ? idx : 20;
  }, [seasons]);

  const [selectedSeasonIdx, setSelectedSeasonIdx] = useState(defaultIdx);
  const [filterStatus, setFilterStatus] = useState<"all" | AnimeStatus>("all");
  const [filterSeason, setFilterSeason] = useState<"all" | SeasonName>("all");
  const [filterYear, setFilterYear] = useState<number>(0);

  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const [draftStatus, setDraftStatus] = useState<"all" | AnimeStatus>("all");
  const [draftSeason, setDraftSeason] = useState<"all" | SeasonName>("all");
  const [draftYear, setDraftYear] = useState<number>(0);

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

  const availableYears = useMemo(() => {
    const set = new Set<number>();
    seasons.forEach((s) => set.add(s.year));
    return Array.from(set).sort((a, b) => b - a);
  }, [seasons]);

  const fetchAnimes = useCallback(async (endpoint: string) => {
    const res = await fetch(endpoint);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = (await res.json()) as { animes?: Anime[] };
    return json.animes ?? [];
  }, []);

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

  const savedFilteredAnimes = useMemo(() => {
    if (filterStatus === "all") return [];
    return userAnimes
      .filter((a) => {
        if (a.status !== filterStatus) return false;
        if (filterSeason !== "all" && a.season?.toLowerCase() !== filterSeason) {
          return false;
        }
        if (filterYear !== 0 && a.year !== filterYear) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        const titleA = a.titleEnglish || a.titleJapanese || "";
        const titleB = b.titleEnglish || b.titleJapanese || "";
        return titleA.localeCompare(titleB);
      });
  }, [userAnimes, filterStatus, filterSeason, filterYear]);

  const categorized = useMemo(() => {
    if (searchQuery || filterStatus !== "all") return null;
    return categorizeAnimes(
      animes,
      selectedSeason.year,
      selectedSeason.season
    );
  }, [animes, filterStatus, searchQuery, selectedSeason.year, selectedSeason.season]);

  const hasActiveFilters =
    filterStatus !== "all" || filterSeason !== "all" || filterYear !== 0;

  const openFilterModal = () => {
    setDraftStatus(filterStatus);
    setDraftSeason(filterSeason);
    setDraftYear(filterYear);
    setFilterModalOpen(true);
  };

  const applyFilters = () => {
    setFilterStatus(draftStatus);
    setFilterSeason(draftSeason);
    setFilterYear(draftYear);

    if (draftStatus === "all" && (draftSeason !== "all" || draftYear !== 0)) {
      const targetYear = draftYear !== 0 ? draftYear : selectedSeason.year;
      const targetSeason =
        draftSeason !== "all" ? draftSeason : selectedSeason.season;
      const matchIdx = seasons.findIndex(
        (s) => s.year === targetYear && s.season === targetSeason
      );
      if (matchIdx >= 0) {
        setSelectedSeasonIdx(matchIdx);
      }
    }
    setFilterModalOpen(false);
  };

  const clearDraftFilters = () => {
    setDraftStatus("all");
    setDraftSeason("all");
    setDraftYear(0);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchQuery(searchInput.trim());
  };

  const toggleCategory = (key: string) => {
    setExpanded((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-4 pb-10 pt-2 sm:px-6">
      {/* Search + Filter Row */}
      <div className="mb-4 flex items-center gap-3">
        <form onSubmit={handleSearchSubmit} className="relative flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8B92A0]" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Buscar anime..."
            className="w-full rounded-full border border-[#232732] bg-[#13161D] py-3 pl-11 pr-10 text-sm text-white placeholder-[#8B92A0] outline-none transition focus:border-[#4ADE80]/60"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => {
                setSearchInput("");
                setSearchQuery("");
              }}
              aria-label="Limpar busca"
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#8B92A0] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </form>

        <button
          type="button"
          onClick={openFilterModal}
          aria-label="Abrir filtros"
          className={`relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border transition ${
            hasActiveFilters
              ? "border-[#4ADE80] bg-[#0F291A] text-[#4ADE80]"
              : "border-[#22C55E]/70 bg-[#0F291A]/70 text-[#4ADE80] hover:bg-[#0F291A]"
          }`}
        >
          <SlidersHorizontal className="h-5 w-5" />
          {hasActiveFilters && (
            <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-[#4ADE80]" />
          )}
        </button>
      </div>

      {/* Season Selector Pills */}
      {!searchQuery && filterStatus === "all" && (
        <div className="no-scrollbar mb-5 flex gap-2.5 overflow-x-auto pb-1">
          {seasons.map((s, idx) => {
            const active = idx === selectedSeasonIdx;
            return (
              <button
                key={`${s.year}-${s.season}`}
                ref={active ? activeSeasonRef : null}
                type="button"
                onClick={() => setSelectedSeasonIdx(idx)}
                className={`shrink-0 rounded-full border px-4 py-2 text-xs font-semibold transition ${
                  active
                    ? "border-[#4ADE80] bg-[#0F291A] text-[#4ADE80]"
                    : "border-[#232732] bg-[#13161D] text-white/80 hover:border-zinc-600 hover:text-white"
                }`}
              >
                {s.label}
              </button>
            );
          })}
        </div>
      )}

      <AdBanner slotId={process.env.NEXT_PUBLIC_ADSENSE_HOME_SLOT} />

      {loading ? (
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="space-y-2">
              <div className="aspect-[2/3] animate-pulse rounded-2xl bg-[#13161D]" />
              <div className="h-3.5 w-3/4 animate-pulse rounded bg-[#13161D]" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6 text-center">
          <p className="text-sm text-rose-200">{error}</p>
          <button
            type="button"
            onClick={() => void loadData()}
            className="mt-3 rounded-xl bg-[#4ADE80] px-4 py-2 text-xs font-bold text-[#0C0E13] hover:bg-[#3CE776]"
          >
            Tentar novamente
          </button>
        </div>
      ) : searchQuery ? (
        <div>
          <h2 className="mb-4 text-base font-bold text-white">
            Resultados para &ldquo;{searchQuery}&rdquo; ({animes.length})
          </h2>
          {animes.length === 0 ? (
            <p className="text-sm text-[#8B92A0]">Nenhum anime encontrado.</p>
          ) : (
            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
              {animes.map((anime) => (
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
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-white">
              Minha Lista —{" "}
              {filterStatus === "watching"
                ? "Assistindo"
                : filterStatus === "completed"
                  ? "Completado"
                  : "Dropado"}{" "}
              ({savedFilteredAnimes.length})
            </h2>
            <button
              type="button"
              onClick={() => {
                setFilterStatus("all");
                setFilterSeason("all");
                setFilterYear(0);
              }}
              className="text-xs font-medium text-[#EF4444] hover:underline"
            >
              Limpar filtro
            </button>
          </div>
          {isGuest ? (
            <p className="text-sm text-[#8B92A0]">
              Faça login para visualizar sua lista sincronizada.
            </p>
          ) : savedFilteredAnimes.length === 0 ? (
            <p className="text-sm text-[#8B92A0]">
              Nenhum anime marcado com este status ainda.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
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
              <section key={catKey}>
                <button
                  type="button"
                  onClick={() => toggleCategory(catKey)}
                  className="mb-3 flex w-full items-center justify-between text-left"
                >
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-bold text-white sm:text-base">
                      {CATEGORY_TITLES[catKey]}
                    </h2>
                    <span className="rounded-full bg-[#13161D] px-2.5 py-0.5 text-xs font-medium text-[#8B92A0]">
                      {list.length}
                    </span>
                  </div>
                  <ChevronDown
                    className={`h-4 w-4 text-[#8B92A0] transition-transform ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {isOpen && (
                  <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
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

      {/* Filter Bottom Sheet / Modal (Figma: filtros) */}
      {filterModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={() => setFilterModalOpen(false)}
          />
          <div className="relative z-10 w-full max-w-md rounded-t-3xl border border-[#232732] bg-[#141720] p-5 shadow-2xl sm:rounded-3xl">
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-zinc-600 sm:hidden" />

            <div className="mb-5 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <SlidersHorizontal className="h-5 w-5 text-[#4ADE80]" />
                <h2 className="text-lg font-bold text-white">Filtros</h2>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={clearDraftFilters}
                  className="text-xs font-semibold text-[#EF4444] hover:underline"
                >
                  Limpar
                </button>
                <button
                  type="button"
                  onClick={() => setFilterModalOpen(false)}
                  aria-label="Fechar filtros"
                  className="rounded-lg p-1 text-white/80 hover:bg-zinc-800 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="space-y-5">
              <div>
                <h3 className="mb-2.5 text-sm font-bold text-white">
                  Status na Lista
                </h3>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      { id: "all", label: "Todos" },
                      { id: "watching", label: "Assistindo" },
                      { id: "completed", label: "Completado" },
                      { id: "dropped", label: "Dropado" },
                    ] as const
                  ).map((opt) => {
                    const active = draftStatus === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setDraftStatus(opt.id)}
                        className={`rounded-full border px-4 py-2 text-xs font-semibold transition ${
                          active
                            ? "border-[#4ADE80] bg-[#0F291A] text-[#4ADE80]"
                            : "border-[#232732] bg-[#13161D] text-[#8B92A0] hover:text-white"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="mb-2.5 text-sm font-bold text-white">
                  Temporada e Ano
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <select
                    value={draftSeason}
                    onChange={(e) =>
                      setDraftSeason(e.target.value as "all" | SeasonName)
                    }
                    className="w-full rounded-2xl border border-[#232732] bg-[#13161D] px-3.5 py-3 text-xs font-medium text-white outline-none focus:border-[#4ADE80]"
                  >
                    <option value="all">Todas as Temporadas</option>
                    <option value="winter">Inverno</option>
                    <option value="spring">Primavera</option>
                    <option value="summer">Verão</option>
                    <option value="fall">Outono</option>
                  </select>

                  <select
                    value={draftYear}
                    onChange={(e) => setDraftYear(Number(e.target.value))}
                    className="w-full rounded-2xl border border-[#232732] bg-[#13161D] px-3.5 py-3 text-xs font-medium text-white outline-none focus:border-[#4ADE80]"
                  >
                    <option value={0}>Todos os Anos</option>
                    {availableYears.map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <button
                type="button"
                onClick={applyFilters}
                className="w-full rounded-2xl bg-[#4ADE80] py-3.5 text-sm font-bold text-[#0C0E13] transition hover:bg-[#3CE776]"
              >
                Aplicar Filtros
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
