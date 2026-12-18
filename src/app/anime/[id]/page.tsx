"use client";

import { useEffect, useState, useCallback, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Play,
  CheckCircle2,
  XCircle,
  Trash2,
  Minus,
  Plus,
  Star,
  ExternalLink,
  Languages,
  Pencil,
  ChevronDown,
  ChevronRight,
  Radio,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { AdBanner } from "@/components/AdBanner";
import { VoiceActorRolesModal } from "@/components/VoiceActorRolesModal";
import { useAuth } from "@/components/AuthProvider";
import {
  getUserAnimeDetail,
  updateWatchedEpisodes,
  updateUserScore,
  getAnimeImpressions,
  saveAnimeImpression,
  deleteAnimeImpression,
  getTranslatedSynopsis,
  saveTranslatedSynopsis,
  type AnimeImpression,
} from "@/lib/firestore";
import type { Anime, AnimeStatus } from "@/types/anime";
import type { AnimeDetailResponse } from "@/app/api/anime/[id]/route";
import type {
  CharacterItem,
  StaffItem,
} from "@/app/api/anime/[id]/credits/route";

const STATUS_OPTIONS: Array<{
  id: AnimeStatus;
  label: string;
  Icon: typeof Play;
}> = [
  { id: "watching", label: "Assistindo", Icon: Play },
  { id: "completed", label: "Completado", Icon: CheckCircle2 },
  { id: "dropped", label: "Dropado", Icon: XCircle },
];

function formatAiringCountdown(airingAtSeconds: number): {
  countdown: string;
  forecast: string;
} {
  const targetMs = airingAtSeconds * 1000;
  const diffMs = targetMs - Date.now();
  let countdown = "Em breve";
  if (diffMs > 0) {
    const totalHours = Math.floor(diffMs / (1000 * 60 * 60));
    const days = Math.floor(totalHours / 24);
    const hours = totalHours % 24;
    if (days > 0) {
      countdown = `${days}d ${hours}h`;
    } else if (totalHours > 0) {
      countdown = `${totalHours}h`;
    } else {
      const mins = Math.max(1, Math.floor(diffMs / (1000 * 60)));
      countdown = `${mins}m`;
    }
  }
  const dt = new Date(targetMs);
  const dd = String(dt.getDate()).padStart(2, "0");
  const mm = String(dt.getMonth() + 1).padStart(2, "0");
  const hh = String(dt.getHours()).padStart(2, "0");
  const min = String(dt.getMinutes()).padStart(2, "0");
  return {
    countdown,
    forecast: `${dd}/${mm} às ${hh}:${min}`,
  };
}

function readCachedDetail(malId: number): AnimeDetailResponse | null {
  if (typeof window === "undefined" || !malId || Number.isNaN(malId)) {
    return null;
  }
  try {
    const cachedDetail = sessionStorage.getItem(`anime_detail_${malId}`);
    if (cachedDetail) {
      return JSON.parse(cachedDetail) as AnimeDetailResponse;
    }
    const preview = sessionStorage.getItem(`anime_preview_${malId}`);
    if (preview) {
      return {
        anime: JSON.parse(preview) as Anime,
        genres: [],
        meanScore: null,
        bannerImage: null,
        streamingLinks: [],
        nextAiringEpisode: null,
        related: [],
      };
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

export default function AnimeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const malId = Number(id);
  const router = useRouter();
  const { user, isGuest, isAdmin, setAnimeStatus } = useAuth();

  const [detail, setDetail] = useState<AnimeDetailResponse | null>(() =>
    readCachedDetail(malId)
  );
  const [characters, setCharacters] = useState<CharacterItem[]>([]);
  const [staff, setStaff] = useState<StaffItem[]>([]);
  const [loading, setLoading] = useState(() => readCachedDetail(malId) === null);
  const [creditsLoading, setCreditsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [watchStatus, setWatchStatus] = useState<AnimeStatus | "none">("none");
  const [watchedEpisodes, setWatchedEpisodes] = useState(0);
  const [userScore, setUserScore] = useState(0);
  const [impressions, setImpressions] = useState<AnimeImpression[]>([]);

  const [translatedSynopsis, setTranslatedSynopsis] = useState<string | null>(
    null
  );
  const [showOriginal, setShowOriginal] = useState(false);
  const [translating, setTranslating] = useState(false);
  const [editingTranslation, setEditingTranslation] = useState(false);
  const [translationDraft, setTranslationDraft] = useState("");
  const [savingTranslation, setSavingTranslation] = useState(false);

  const [synopsisOpen, setSynopsisOpen] = useState(false);
  const [relatedOpen, setRelatedOpen] = useState(true);
  const [impressionsOpen, setImpressionsOpen] = useState(false);
  const [dubladoresOpen, setDubladoresOpen] = useState(false);
  const [staffOpen, setStaffOpen] = useState(false);

  const [selectedActor, setSelectedActor] = useState<{
    id: number;
    name: string;
    imageUrl: string;
  } | null>(null);

  const [impEpisode, setImpEpisode] = useState(1);
  const [impText, setImpText] = useState("");
  const [impIsFirst, setImpIsFirst] = useState(false);
  const [savingImp, setSavingImp] = useState(false);

  const anime: Anime | null = detail?.anime ?? null;
  const displayTitle =
    anime?.titleEnglish?.trim() ||
    anime?.titleJapanese?.trim() ||
    `Anime #${malId}`;

  useEffect(() => {
    if (!malId || Number.isNaN(malId)) return;
    let cancelled = false;
    const hasCached = readCachedDetail(malId) !== null;

    fetch(`/api/anime/${malId}`)
      .then((r) => {
        if (!r.ok) throw new Error("NOT_FOUND");
        return r.json() as Promise<AnimeDetailResponse>;
      })
      .then((detailData) => {
        if (cancelled) return;
        setDetail(detailData);
        setLoading(false);
        try {
          sessionStorage.setItem(
            `anime_detail_${malId}`,
            JSON.stringify(detailData)
          );
        } catch {
          // ignore
        }
      })
      .catch(() => {
        if (!cancelled && !hasCached) {
          setError("Não foi possível carregar os detalhes deste anime.");
          setLoading(false);
        }
      });

    fetch(`/api/anime/${malId}/credits`)
      .then((r) =>
        r.ok
          ? (r.json() as Promise<{
              characters: CharacterItem[];
              staff: StaffItem[];
            }>)
          : { characters: [], staff: [] }
      )
      .then((creditsData) => {
        if (cancelled) return;
        setCharacters(creditsData.characters ?? []);
        setStaff(creditsData.staff ?? []);
        setCreditsLoading(false);
      })
      .catch(() => {
        if (!cancelled) setCreditsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [malId]);

  useEffect(() => {
    if (!malId || Number.isNaN(malId) || isGuest || !user) return;
    let cancelled = false;

    Promise.all([
      getUserAnimeDetail(user.uid, malId),
      getAnimeImpressions(user.uid, malId),
    ]).then(([userData, imps]) => {
      if (cancelled) return;
      setWatchStatus(userData.status ?? "none");
      setWatchedEpisodes(userData.watchedEpisodes);
      setUserScore(userData.userScore);
      setImpEpisode(Math.max(1, userData.watchedEpisodes || 1));
      setImpressions(imps);
    });

    return () => {
      cancelled = true;
    };
  }, [malId, isGuest, user]);

  useEffect(() => {
    const synopsis = detail?.anime?.synopsis?.trim();
    if (!synopsis || !malId) return;
    let cancelled = false;

    async function loadTranslation() {
      setTranslating(true);
      try {
        const cached = await getTranslatedSynopsis(malId);
        if (cached && !cancelled) {
          setTranslatedSynopsis(cached);
          setTranslating(false);
          return;
        }
        const res = await fetch("/api/translate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: synopsis }),
        });
        if (res.ok && !cancelled) {
          const data = (await res.json()) as { translatedText?: string };
          if (data.translatedText) {
            setTranslatedSynopsis(data.translatedText);
          }
        }
      } catch {
        // fallback to original synopsis
      } finally {
        if (!cancelled) setTranslating(false);
      }
    }

    void loadTranslation();
    return () => {
      cancelled = true;
    };
  }, [detail?.anime?.synopsis, malId]);

  const requireAuth = useCallback(() => {
    if (isGuest || !user) {
      router.push("/login");
      return false;
    }
    return true;
  }, [isGuest, user, router]);

  const handleStatusChange = async (newStatus: AnimeStatus | null) => {
    if (!anime || !requireAuth()) return;
    setWatchStatus(newStatus ?? "none");
    await setAnimeStatus(anime, newStatus);
  };

  const handleEpisodeChange = async (nextEp: number) => {
    if (!anime || !requireAuth() || !user) return;
    const clamped = Math.max(
      0,
      anime.episodes ? Math.min(anime.episodes, nextEp) : nextEp
    );
    setWatchedEpisodes(clamped);
    await updateWatchedEpisodes(user.uid, malId, displayTitle, clamped);
  };

  const handleScoreChange = async (score: number) => {
    if (!anime || !requireAuth() || !user) return;
    setUserScore(score);
    await updateUserScore(user.uid, malId, displayTitle, score);
  };

  const handleSaveImpression = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requireAuth() || !user || !impText.trim()) return;
    setSavingImp(true);
    try {
      await saveAnimeImpression(user.uid, malId, displayTitle, {
        episode: impEpisode,
        text: impText.trim(),
        isFirst: impIsFirst,
      });
      const updated = await getAnimeImpressions(user.uid, malId);
      setImpressions(updated);
      setImpText("");
      setImpIsFirst(false);
    } finally {
      setSavingImp(false);
    }
  };

  const handleDeleteImpression = async (ep: number) => {
    if (!requireAuth() || !user) return;
    await deleteAnimeImpression(user.uid, malId, ep);
    setImpressions((prev) => prev.filter((item) => item.episode !== ep));
  };

  const handleSaveTranslation = async () => {
    if (!isAdmin || !anime?.synopsis || !translationDraft.trim()) return;
    setSavingTranslation(true);
    try {
      await saveTranslatedSynopsis(
        malId,
        anime.synopsis,
        translationDraft.trim()
      );
      setTranslatedSynopsis(translationDraft.trim());
      setEditingTranslation(false);
    } finally {
      setSavingTranslation(false);
    }
  };

  const totalEpisodes = anime?.episodes ?? null;
  const progressPct =
    totalEpisodes && totalEpisodes > 0
      ? Math.min(100, Math.round((watchedEpisodes / totalEpisodes) * 100))
      : null;

  const airingInfo = detail?.nextAiringEpisode
    ? formatAiringCountdown(detail.nextAiringEpisode.airingAt)
    : null;

  return (
    <div className="flex min-h-screen flex-col bg-[#0C0E13]">
      <Navbar />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 pb-16 pt-3 sm:px-6">
        <Link
          href="/"
          className="mb-4 inline-flex items-center gap-2 text-xs font-semibold text-[#8B92A0] transition hover:text-[#4ADE80]"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar para o catálogo
        </Link>

        {loading ? (
          <div className="space-y-4">
            <div className="h-56 animate-pulse rounded-3xl bg-[#13161D]" />
            <div className="h-24 animate-pulse rounded-3xl bg-[#13161D]" />
            <div className="h-24 animate-pulse rounded-3xl bg-[#13161D]" />
          </div>
        ) : error || !anime ? (
          <div className="rounded-3xl border border-rose-500/30 bg-rose-500/10 p-8 text-center">
            <p className="text-sm text-rose-200">
              {error ?? "Anime não encontrado."}
            </p>
            <Link
              href="/"
              className="mt-4 inline-block rounded-xl bg-[#4ADE80] px-4 py-2 text-xs font-bold text-[#0C0E13]"
            >
              Voltar ao início
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Hero */}
            <section className="relative overflow-hidden rounded-3xl border border-[#232732] bg-[#13161D]">
              {detail?.bannerImage && (
                <div className="absolute inset-x-0 top-0 h-40 opacity-20">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={detail.bannerImage}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-b from-transparent to-[#13161D]" />
                </div>
              )}

              <div className="relative flex flex-col gap-5 p-5 sm:flex-row">
                <div className="mx-auto w-36 shrink-0 overflow-hidden rounded-2xl border border-[#232732] bg-[#0C0E13] shadow-xl sm:mx-0 sm:w-40">
                  <div className="aspect-[2/3]">
                    {anime.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={anime.imageUrl}
                        alt={displayTitle}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-xs text-[#8B92A0]">
                        Sem imagem
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between gap-3">
                  <div className="space-y-1.5">
                    <h1 className="text-xl font-extrabold text-white sm:text-2xl">
                      {displayTitle}
                    </h1>
                    {anime.titleJapanese &&
                      anime.titleJapanese !== displayTitle && (
                        <p className="text-xs text-[#8B92A0]">
                          {anime.titleJapanese}
                        </p>
                      )}

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs">
                      {anime.season && anime.year && (
                        <span className="font-bold uppercase text-[#4ADE80]">
                          {anime.season} {anime.year}
                        </span>
                      )}
                      {anime.studio && (
                        <span className="text-[#8B92A0]">
                          estúdio:{" "}
                          <span className="text-white">{anime.studio}</span>
                        </span>
                      )}
                      {anime.source && (
                        <span className="text-[#8B92A0]">
                          fonte:{" "}
                          <span className="text-white">{anime.source}</span>
                        </span>
                      )}
                      {detail?.meanScore && (
                        <span className="inline-flex items-center gap-1 font-semibold text-[#4ADE80]">
                          <Star className="h-3.5 w-3.5 fill-current" />
                          {detail.meanScore.toFixed(1)}
                        </span>
                      )}
                    </div>

                    {detail?.genres && detail.genres.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {detail.genres.map((g) => (
                          <span
                            key={g}
                            className="rounded-lg bg-[#1A1E29] px-2 py-0.5 text-[11px] text-zinc-300"
                          >
                            {g}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Status Controls */}
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {STATUS_OPTIONS.map(({ id: st, label, Icon }) => {
                      const active = watchStatus === st;
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() => void handleStatusChange(st)}
                          className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                            active
                              ? "border-[#4ADE80] bg-[#0F291A] text-[#4ADE80]"
                              : "border-[#232732] bg-[#0C0E13] text-[#8B92A0] hover:text-white"
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5" />
                          {label}
                        </button>
                      );
                    })}
                    {watchStatus !== "none" && (
                      <button
                        type="button"
                        onClick={() => void handleStatusChange(null)}
                        title="Remover da lista"
                        className="inline-flex items-center gap-1 rounded-full border border-[#232732] bg-[#0C0E13] px-3 py-1.5 text-xs font-medium text-[#EF4444] hover:border-[#EF4444]/40"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </section>

            {/* Progresso & Nota */}
            <section className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-3xl border border-[#232732] bg-[#13161D] p-5">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-sm font-bold text-white">Episódios</h2>
                  <span className="text-xs font-semibold text-[#4ADE80]">
                    {watchedEpisodes}
                    {totalEpisodes ? ` / ${totalEpisodes}` : " eps"}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      void handleEpisodeChange(watchedEpisodes - 1)
                    }
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-rose-500/40 bg-rose-500/10 text-rose-400 transition hover:bg-rose-500/20"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <input
                    type="number"
                    min={0}
                    max={totalEpisodes ?? undefined}
                    value={watchedEpisodes}
                    onChange={(e) =>
                      void handleEpisodeChange(Number(e.target.value) || 0)
                    }
                    className="w-16 rounded-xl border border-[#232732] bg-[#0C0E13] py-1.5 text-center text-sm font-bold text-white outline-none focus:border-[#4ADE80]"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      void handleEpisodeChange(watchedEpisodes + 1)
                    }
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-[#4ADE80]/40 bg-[#0F291A] text-[#4ADE80] transition hover:bg-[#4ADE80] hover:text-[#0C0E13]"
                  >
                    <Plus className="h-4 w-4" strokeWidth={2.5} />
                  </button>
                </div>

                {progressPct !== null && (
                  <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-[#0C0E13]">
                    <div
                      className="h-full rounded-full bg-[#4ADE80] transition-all"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                )}

                {detail?.nextAiringEpisode && airingInfo && (
                  <div className="mt-4 border-t border-[#232732] pt-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Radio className="h-3.5 w-3.5 text-[#4ADE80]" />
                        <span className="text-xs font-bold text-white">
                          {detail.nextAiringEpisode.episode
                            ? `Próximo Episódio: ${detail.nextAiringEpisode.episode}`
                            : "Próximo Episódio"}
                        </span>
                      </div>
                      <span className="rounded-full bg-[#0F291A] px-2.5 py-0.5 text-[11px] font-bold text-[#4ADE80]">
                        {airingInfo.countdown}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-[#8B92A0]">
                      Previsão: {airingInfo.forecast}
                    </p>
                  </div>
                )}
              </div>

              <div className="rounded-3xl border border-[#232732] bg-[#13161D] p-5">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-sm font-bold text-white">Sua Nota</h2>
                  <span className="text-xs font-semibold text-[#4ADE80]">
                    {userScore > 0 ? `${userScore} / 10` : "Sem nota"}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {Array.from({ length: 10 }, (_, idx) => idx + 1).map((n) => {
                    const filled = n <= userScore;
                    return (
                      <button
                        key={n}
                        type="button"
                        onClick={() => void handleScoreChange(n)}
                        title={`Nota ${n}`}
                        className="rounded-lg p-1 transition hover:scale-110"
                      >
                        <Star
                          className={`h-5 w-5 ${
                            filled
                              ? "fill-[#4ADE80] text-[#4ADE80]"
                              : "text-zinc-600"
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* Streaming Links (App Image 1) */}
            {detail?.streamingLinks && detail.streamingLinks.length > 0 && (
              <section className="rounded-3xl border border-[#232732] bg-[#13161D] p-5">
                <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-white">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#4ADE80] text-[#0C0E13]">
                    <Play className="h-3 w-3 fill-current" />
                  </span>
                  Streaming:
                </h2>
                <div className="flex flex-wrap gap-2.5">
                  {detail.streamingLinks.map((link) => (
                    <a
                      key={`${link.site}-${link.url}`}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-2xl border border-[#4ADE80]/50 bg-[#0F291A]/60 px-4 py-2 text-xs font-semibold text-[#4ADE80] transition hover:bg-[#0F291A]"
                    >
                      {link.site}
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  ))}
                </div>
              </section>
            )}

            <AdBanner slotId={process.env.NEXT_PUBLIC_ADSENSE_DETAIL_SLOT} />

            {/* Sinopse Accordion (App Image 1) */}
            {anime.synopsis && (
              <section className="rounded-3xl border border-[#232732] bg-[#13161D] p-5">
                <button
                  type="button"
                  onClick={() => setSynopsisOpen((prev) => !prev)}
                  className="flex w-full items-center justify-between text-left"
                >
                  <h2 className="text-sm font-bold text-white">Sinopse</h2>
                  <ChevronDown
                    className={`h-5 w-5 text-white/80 transition-transform ${
                      synopsisOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {synopsisOpen && (
                  <div className="mt-4 space-y-3 border-t border-[#232732] pt-4">
                    <div className="flex flex-wrap items-center justify-end gap-2">
                      {translatedSynopsis && (
                        <button
                          type="button"
                          onClick={() => setShowOriginal((prev) => !prev)}
                          className="inline-flex items-center gap-1.5 rounded-full border border-[#232732] bg-[#0C0E13] px-3 py-1 text-[11px] font-medium text-[#8B92A0] hover:text-white"
                        >
                          <Languages className="h-3.5 w-3.5 text-[#4ADE80]" />
                          {showOriginal
                            ? "Ver em Português"
                            : "Ver Original (EN)"}
                        </button>
                      )}
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => {
                            setTranslationDraft(
                              translatedSynopsis ?? anime.synopsis ?? ""
                            );
                            setEditingTranslation((prev) => !prev);
                          }}
                          className="inline-flex items-center gap-1 rounded-full border border-[#4ADE80]/40 bg-[#0F291A] px-3 py-1 text-[11px] font-semibold text-[#4ADE80]"
                        >
                          <Pencil className="h-3 w-3" />
                          Editar tradução (Admin)
                        </button>
                      )}
                    </div>

                    {editingTranslation && isAdmin ? (
                      <div className="space-y-3">
                        <textarea
                          rows={5}
                          value={translationDraft}
                          onChange={(e) => setTranslationDraft(e.target.value)}
                          className="w-full rounded-2xl border border-[#232732] bg-[#0C0E13] p-3 text-sm text-white outline-none focus:border-[#4ADE80]"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingTranslation(false)}
                            className="rounded-xl border border-[#232732] px-4 py-2 text-xs text-[#8B92A0]"
                          >
                            Cancelar
                          </button>
                          <button
                            type="button"
                            disabled={savingTranslation}
                            onClick={() => void handleSaveTranslation()}
                            className="rounded-xl bg-[#4ADE80] px-4 py-2 text-xs font-bold text-[#0C0E13]"
                          >
                            {savingTranslation
                              ? "Salvando..."
                              : "Salvar globalmente"}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p className="whitespace-pre-line text-sm leading-relaxed text-zinc-300">
                        {translating && !translatedSynopsis
                          ? "Traduzindo sinopse..."
                          : showOriginal || !translatedSynopsis
                            ? anime.synopsis
                            : translatedSynopsis}
                      </p>
                    )}
                  </div>
                )}
              </section>
            )}

            {/* Relacionados Accordion (App Image 2) */}
            {detail?.related && detail.related.length > 0 && (
              <section className="rounded-3xl border border-[#232732] bg-[#13161D] p-5">
                <button
                  type="button"
                  onClick={() => setRelatedOpen((prev) => !prev)}
                  className="flex w-full items-center justify-between text-left"
                >
                  <h2 className="text-sm font-bold text-white">Relacionados</h2>
                  <ChevronDown
                    className={`h-5 w-5 text-white/80 transition-transform ${
                      relatedOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {relatedOpen && (
                  <div className="no-scrollbar mt-4 flex gap-3 overflow-x-auto pb-1">
                    {detail.related.map((rel, idx) => {
                      const canNavigate =
                        rel.mediaType === "ANIME" && rel.malId !== null;
                      const cardInner = (
                        <div className="w-32 shrink-0">
                          <div className="relative aspect-[2/3] w-full overflow-hidden rounded-2xl bg-[#0C0E13]">
                            {rel.imageUrl && (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={rel.imageUrl}
                                alt={rel.title}
                                loading="lazy"
                                className="h-full w-full object-cover"
                              />
                            )}
                            {rel.mediaType === "MANGA" && (
                              <span className="absolute right-1.5 top-1.5 rounded-md bg-black/75 px-1.5 py-0.5 text-[10px] font-bold text-white">
                                MANGÁ
                              </span>
                            )}
                          </div>
                          <p className="mt-1.5 truncate text-[11px] font-semibold text-[#4ADE80]">
                            {rel.relationType}
                          </p>
                          <p className="line-clamp-2 text-xs font-medium text-zinc-200">
                            {rel.title}
                          </p>
                        </div>
                      );

                      return canNavigate ? (
                        <Link
                          key={`${rel.malId}-${idx}`}
                          href={`/anime/${rel.malId}`}
                          className="transition hover:opacity-90"
                        >
                          {cardInner}
                        </Link>
                      ) : (
                        <div key={`${rel.title}-${idx}`}>{cardInner}</div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {/* Visualizar Impressões Button + Section (App Image 2) */}
            <section className="rounded-3xl border border-[#232732] bg-[#13161D] p-5">
              <button
                type="button"
                onClick={() => setImpressionsOpen((prev) => !prev)}
                className="flex w-full items-center justify-between text-left"
              >
                <span className="text-sm font-bold uppercase tracking-wide text-white">
                  Visualizar Impressões ({impressions.length})
                </span>
                <ChevronDown
                  className={`h-5 w-5 text-white/80 transition-transform ${
                    impressionsOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {impressionsOpen && (
                <div className="mt-4 border-t border-[#232732] pt-4">
                  <form
                    onSubmit={handleSaveImpression}
                    className="mb-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="flex items-center gap-2 text-xs text-[#8B92A0]">
                        Episódio:
                        <input
                          type="number"
                          min={1}
                          value={impEpisode}
                          onChange={(e) =>
                            setImpEpisode(
                              Math.max(1, Number(e.target.value) || 1)
                            )
                          }
                          className="w-16 rounded-xl border border-[#232732] bg-[#0C0E13] px-2.5 py-1.5 text-center text-xs font-bold text-white outline-none focus:border-[#4ADE80]"
                        />
                      </label>
                      <label className="flex items-center gap-2 text-xs text-zinc-300">
                        <input
                          type="checkbox"
                          checked={impIsFirst}
                          onChange={(e) => setImpIsFirst(e.target.checked)}
                          className="accent-[#4ADE80]"
                        />
                        Primeiras Impressões
                      </label>
                    </div>

                    <textarea
                      rows={3}
                      value={impText}
                      onChange={(e) => setImpText(e.target.value)}
                      placeholder="Escreva o que achou deste episódio..."
                      className="w-full rounded-2xl border border-[#232732] bg-[#0C0E13] p-3 text-sm text-white placeholder-[#8B92A0] outline-none focus:border-[#4ADE80]"
                    />

                    <button
                      type="submit"
                      disabled={savingImp || !impText.trim()}
                      className="rounded-xl bg-[#4ADE80] px-5 py-2.5 text-xs font-bold text-[#0C0E13] transition hover:bg-[#3CE776] disabled:opacity-50"
                    >
                      {savingImp ? "Salvando..." : "Salvar Impressão"}
                    </button>
                  </form>

                  {impressions.length === 0 ? (
                    <p className="text-xs text-[#8B92A0]">
                      {isGuest
                        ? "Faça login para registrar suas impressões."
                        : "Nenhuma impressão registrada ainda."}
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {impressions.map((imp) => (
                        <div
                          key={imp.episode}
                          className="rounded-2xl border border-[#232732] bg-[#0C0E13] p-4"
                        >
                          <div className="mb-1.5 flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="rounded-full bg-[#0F291A] px-2.5 py-0.5 text-[11px] font-semibold text-[#4ADE80]">
                                Episódio {imp.episode}
                              </span>
                              {imp.isFirst && (
                                <span className="rounded-full bg-zinc-800 px-2 py-0.5 text-[10px] text-zinc-300">
                                  Primeiras Impressões
                                </span>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                void handleDeleteImpression(imp.episode)
                              }
                              className="text-zinc-500 hover:text-[#EF4444]"
                              title="Excluir impressão"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <p className="whitespace-pre-line text-sm text-zinc-200">
                            {imp.text}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </section>

            {/* DUBLADORES Accordion (App Image 3) */}
            <section className="rounded-3xl border border-[#232732] bg-[#13161D] p-5">
              <button
                type="button"
                onClick={() => setDubladoresOpen((prev) => !prev)}
                className="flex w-full items-center justify-between text-left"
              >
                <h2 className="text-sm font-bold uppercase tracking-wide text-white">
                  Dubladores
                </h2>
                <ChevronDown
                  className={`h-5 w-5 text-white/80 transition-transform ${
                    dubladoresOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {dubladoresOpen && (
                <div className="mt-4 space-y-3">
                  {creditsLoading ? (
                    Array.from({ length: 4 }).map((_, idx) => (
                      <div
                        key={idx}
                        className="h-24 animate-pulse rounded-2xl bg-[#0C0E13]"
                      />
                    ))
                  ) : characters.length === 0 ? (
                    <p className="text-xs text-[#8B92A0]">
                      Nenhum dublador disponível no momento.
                    </p>
                  ) : (
                    characters.map((ch) => (
                        <div
                          key={ch.id}
                          className="rounded-2xl border border-[#232732] bg-[#0C0E13] p-3"
                        >
                          {/* Character row */}
                          <div className="flex items-center gap-3">
                            <div className="h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-zinc-900">
                              {ch.imageUrl && (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={ch.imageUrl}
                                  alt={ch.name}
                                  loading="lazy"
                                  className="h-full w-full object-cover"
                                />
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-bold text-white">
                                {ch.name}
                              </p>
                              <p className="text-xs text-[#8B92A0]">
                                Personagem • {ch.role}
                              </p>
                            </div>
                          </div>

                          {/* Voice Actor row (clickable) */}
                          {ch.voiceActor && (
                            <button
                              type="button"
                              onClick={() => setSelectedActor(ch.voiceActor!)}
                              className="mt-3 flex w-full items-center justify-between gap-3 rounded-xl p-1.5 text-left transition hover:bg-[#13161D]"
                            >
                              <div className="flex min-w-0 items-center gap-3">
                                <div className="h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-zinc-900">
                                  {ch.voiceActor.imageUrl && (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img
                                      src={ch.voiceActor.imageUrl}
                                      alt={ch.voiceActor.name}
                                      loading="lazy"
                                      className="h-full w-full object-cover"
                                    />
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-bold text-[#4ADE80]">
                                    {ch.voiceActor.name}
                                  </p>
                                  <p className="text-xs text-[#8B92A0]">
                                    Dublador • Japonês (Clique para ver papéis)
                                  </p>
                                </div>
                              </div>
                              <ChevronRight className="h-4 w-4 shrink-0 text-[#8B92A0]" />
                            </button>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                )}
              </section>

            {/* STAFF Accordion (App Image 5) */}
            <section className="rounded-3xl border border-[#232732] bg-[#13161D] p-5">
              <button
                type="button"
                onClick={() => setStaffOpen((prev) => !prev)}
                className="flex w-full items-center justify-between text-left"
              >
                <h2 className="text-sm font-bold uppercase tracking-wide text-white">
                  Staff
                </h2>
                <ChevronDown
                  className={`h-5 w-5 text-white/80 transition-transform ${
                    staffOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {staffOpen && (
                <div className="mt-4 divide-y divide-[#232732]/60">
                  {creditsLoading ? (
                    <div className="h-28 animate-pulse rounded-2xl bg-[#0C0E13]" />
                  ) : staff.length === 0 ? (
                    <p className="py-2 text-xs text-[#8B92A0]">
                      Nenhuma informação de staff disponível no momento.
                    </p>
                  ) : (
                    staff.map((person) => (
                      <div
                        key={person.id}
                        className="flex items-center justify-between gap-4 py-2.5 text-xs sm:text-sm"
                      >
                        <span className="font-semibold text-white">
                          {person.name}
                        </span>
                        <span className="text-right text-[#8B92A0]">
                          {person.positions.join(", ")}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      <VoiceActorRolesModal
        key={selectedActor?.id ?? "none"}
        actor={selectedActor}
        onClose={() => setSelectedActor(null)}
      />
    </div>
  );
}
