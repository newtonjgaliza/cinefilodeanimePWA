import { NextRequest, NextResponse } from "next/server";
import type { Anime } from "@/types/anime";

const MAL_CLIENT_ID =
  process.env.MAL_CLIENT_ID ?? "2ccca62433f91d447352403d0644fbaa";

export interface StreamingLink {
  site: string;
  url: string;
}

export interface RelatedWork {
  malId: number | null;
  title: string;
  relationType: string;
  mediaType: "ANIME" | "MANGA";
  imageUrl: string;
}

export interface AnimeDetailResponse {
  anime: Anime;
  genres: string[];
  meanScore: number | null;
  bannerImage: string | null;
  streamingLinks: StreamingLink[];
  nextAiringEpisode: {
    episode: number | null;
    airingAt: number;
  } | null;
  related: RelatedWork[];
}

const WEEKDAY_MAP: Record<string, number> = {
  sunday: 0,
  sundays: 0,
  monday: 1,
  mondays: 1,
  tuesday: 2,
  tuesdays: 2,
  wednesday: 3,
  wednesdays: 3,
  thursday: 4,
  thursdays: 4,
  friday: 5,
  fridays: 5,
  saturday: 6,
  saturdays: 6,
};

function computeNextBroadcastAiringAt(
  dayOfWeek?: string,
  startTime?: string
): number | null {
  if (!dayOfWeek) return null;
  const targetDay = WEEKDAY_MAP[dayOfWeek.toLowerCase().trim()];
  if (targetDay === undefined) return null;

  const [hhStr, mmStr] = (startTime ?? "00:00").split(":");
  const jstHour = Number(hhStr) || 0;
  const jstMin = Number(mmStr) || 0;

  // Compute next occurrence in JST (UTC+9), then convert to UTC unix seconds
  const nowUtcMs = Date.now();
  const jstOffsetMs = 9 * 60 * 60 * 1000;
  const nowJst = new Date(nowUtcMs + jstOffsetMs);

  const candidateJst = new Date(nowJst.getTime());
  candidateJst.setUTCHours(jstHour, jstMin, 0, 0);

  let daysAhead = (targetDay - nowJst.getUTCDay() + 7) % 7;
  if (daysAhead === 0 && candidateJst.getTime() <= nowJst.getTime()) {
    daysAhead = 7;
  }
  candidateJst.setUTCDate(candidateJst.getUTCDate() + daysAhead);

  return Math.floor((candidateJst.getTime() - jstOffsetMs) / 1000);
}

async function fetchMalDetail(malId: number) {
  const fields = [
    "id",
    "title",
    "alternative_titles",
    "main_picture",
    "start_season",
    "num_episodes",
    "studios",
    "source",
    "synopsis",
    "media_type",
    "start_date",
    "status",
    "broadcast",
    "genres",
    "mean",
    "related_anime",
    "related_manga",
  ].join(",");

  const res = await fetch(
    `https://api.myanimelist.net/v2/anime/${malId}?fields=${fields}`,
    {
      headers: { "X-MAL-CLIENT-ID": MAL_CLIENT_ID },
      signal: AbortSignal.timeout(6000),
    }
  );
  if (!res.ok) throw new Error(`MAL detail HTTP ${res.status}`);
  return (await res.json()) as {
    id: number;
    title?: string;
    alternative_titles?: { en?: string; ja?: string };
    main_picture?: { large?: string; medium?: string };
    start_season?: { year?: number; season?: string };
    num_episodes?: number;
    studios?: Array<{ name: string }>;
    source?: string;
    synopsis?: string;
    media_type?: string;
    start_date?: string;
    status?: string;
    broadcast?: { day_of_the_week?: string; start_time?: string };
    genres?: Array<{ name: string }>;
    mean?: number;
    related_anime?: Array<{
      node: {
        id: number;
        title: string;
        main_picture?: { large?: string; medium?: string };
      };
      relation_type_formatted?: string;
    }>;
    related_manga?: Array<{
      node: {
        id: number;
        title: string;
        main_picture?: { large?: string; medium?: string };
      };
      relation_type_formatted?: string;
    }>;
  };
}

async function fetchAniListDetail(malId: number) {
  const query = `
    query ($idMal: Int) {
      Media(idMal: $idMal, type: ANIME) {
        bannerImage
        coverImage { extraLarge large }
        meanScore
        genres
        episodes
        status
        description(asHtml: false)
        studios(isMain: true) { nodes { name } }
        nextAiringEpisode { episode airingAt }
        externalLinks { site url type }
        relations {
          edges {
            relationType
            node {
              idMal
              type
              title { romaji english }
              coverImage { large medium }
            }
          }
        }
      }
    }
  `;
  try {
    const res = await fetch("https://graphql.anilist.co", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ query, variables: { idMal: malId } }),
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      data?: {
        Media?: {
          bannerImage?: string | null;
          coverImage?: { extraLarge?: string; large?: string };
          meanScore?: number | null;
          genres?: string[];
          episodes?: number | null;
          status?: string | null;
          description?: string | null;
          studios?: { nodes?: Array<{ name: string }> };
          nextAiringEpisode?: { episode: number; airingAt: number } | null;
          externalLinks?: Array<{ site: string; url: string; type?: string }>;
          relations?: {
            edges?: Array<{
              relationType?: string;
              node?: {
                idMal?: number | null;
                type?: "ANIME" | "MANGA";
                title?: { romaji?: string; english?: string };
                coverImage?: { large?: string; medium?: string };
              };
            }>;
          };
        };
      };
    };
    return json.data?.Media ?? null;
  } catch {
    return null;
  }
}

async function fetchJikanDetail(malId: number) {
  const res = await fetch(`https://api.jikan.moe/v4/anime/${malId}/full`, {
    signal: AbortSignal.timeout(6000),
  });
  if (!res.ok) throw new Error(`Jikan detail HTTP ${res.status}`);
  const json = (await res.json()) as {
    data?: {
      mal_id: number;
      title?: string;
      title_english?: string;
      images?: { jpg?: { large_image_url?: string; image_url?: string } };
      season?: string;
      year?: number;
      episodes?: number;
      studios?: Array<{ name: string }>;
      source?: string;
      synopsis?: string;
      type?: string;
      aired?: { from?: string };
      genres?: Array<{ name: string }>;
      status?: string;
      score?: number;
      streaming?: Array<{ name: string; url: string }>;
      broadcast?: { day?: string; time?: string };
    };
  };
  return json.data ?? null;
}

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const malId = Number(id);
  if (!malId || Number.isNaN(malId)) {
    return NextResponse.json({ error: "ID inválido." }, { status: 400 });
  }

  const [malRes, aniRes] = await Promise.allSettled([
    fetchMalDetail(malId),
    fetchAniListDetail(malId),
  ]);

  const ani = aniRes.status === "fulfilled" ? aniRes.value : null;

  let anime: Anime | null = null;
  let genres: string[] = [];
  let meanScore: number | null = null;
  let streamingLinks: StreamingLink[] = [];
  let related: RelatedWork[] = [];
  let nextAiringEpisode: { episode: number | null; airingAt: number } | null =
    ani?.nextAiringEpisode ?? null;

  if (ani?.externalLinks) {
    streamingLinks = ani.externalLinks
      .filter((l) => l.type === "STREAMING")
      .map((l) => ({ site: l.site, url: l.url }));
  }

  if (ani?.relations?.edges) {
    related = ani.relations.edges
      .filter((e) => e.node)
      .map((e) => ({
        malId: e.node?.idMal ?? null,
        title: e.node?.title?.english || e.node?.title?.romaji || "Sem título",
        relationType: (e.relationType ?? "RELATED")
          .replace(/_/g, " ")
          .toLowerCase()
          .replace(/^\w/, (c) => c.toUpperCase()),
        mediaType: e.node?.type === "MANGA" ? "MANGA" : "ANIME",
        imageUrl:
          e.node?.coverImage?.large ?? e.node?.coverImage?.medium ?? "",
      }));
  }

  if (malRes.status === "fulfilled") {
    const mal = malRes.value;
    genres = mal.genres?.map((g) => g.name) ?? ani?.genres ?? [];
    meanScore = mal.mean ?? (ani?.meanScore ? ani.meanScore / 10 : null);
    anime = {
      malId: mal.id,
      titleJapanese: mal.title ?? "",
      titleEnglish: mal.alternative_titles?.en || mal.title || "",
      imageUrl:
        mal.main_picture?.large ??
        mal.main_picture?.medium ??
        ani?.coverImage?.extraLarge ??
        "",
      season: mal.start_season?.season ?? null,
      year: mal.start_season?.year ?? null,
      episodes:
        mal.num_episodes && mal.num_episodes > 0
          ? mal.num_episodes
          : ani?.episodes ?? null,
      studio: mal.studios?.[0]?.name ?? ani?.studios?.nodes?.[0]?.name ?? null,
      source: mal.source ?? null,
      synopsis: mal.synopsis ?? ani?.description ?? null,
      type: mal.media_type ?? null,
      startDate: mal.start_date ?? null,
      isHentai: genres.some((g) => g.toLowerCase() === "hentai"),
      airingStatus: mal.status ?? null,
    };

    if (related.length === 0) {
      const malRelatedAnimes: RelatedWork[] = (mal.related_anime ?? []).map(
        (r) => ({
          malId: r.node.id,
          title: r.node.title,
          relationType: r.relation_type_formatted ?? "Relacionado",
          mediaType: "ANIME",
          imageUrl:
            r.node.main_picture?.large ?? r.node.main_picture?.medium ?? "",
        })
      );
      const malRelatedMangas: RelatedWork[] = (mal.related_manga ?? []).map(
        (r) => ({
          malId: r.node.id,
          title: r.node.title,
          relationType: r.relation_type_formatted ?? "Adaptação",
          mediaType: "MANGA",
          imageUrl:
            r.node.main_picture?.large ?? r.node.main_picture?.medium ?? "",
        })
      );
      related = [...malRelatedMangas, ...malRelatedAnimes];
    }

    if (
      !nextAiringEpisode &&
      (mal.status === "currently_airing" || ani?.status === "RELEASING") &&
      mal.broadcast?.day_of_the_week
    ) {
      const computedAt = computeNextBroadcastAiringAt(
        mal.broadcast.day_of_the_week,
        mal.broadcast.start_time
      );
      if (computedAt) {
        nextAiringEpisode = { episode: null, airingAt: computedAt };
      }
    }
  } else {
    try {
      const jikan = await fetchJikanDetail(malId);
      if (jikan) {
        genres = jikan.genres?.map((g) => g.name) ?? ani?.genres ?? [];
        meanScore = jikan.score ?? (ani?.meanScore ? ani.meanScore / 10 : null);
        if (streamingLinks.length === 0 && jikan.streaming) {
          streamingLinks = jikan.streaming.map((s) => ({
            site: s.name,
            url: s.url,
          }));
        }
        anime = {
          malId: jikan.mal_id,
          titleJapanese: jikan.title ?? "",
          titleEnglish: jikan.title_english || jikan.title || "",
          imageUrl:
            jikan.images?.jpg?.large_image_url ??
            jikan.images?.jpg?.image_url ??
            ani?.coverImage?.extraLarge ??
            "",
          season: jikan.season ?? null,
          year: jikan.year ?? null,
          episodes: jikan.episodes ?? ani?.episodes ?? null,
          studio:
            jikan.studios?.[0]?.name ?? ani?.studios?.nodes?.[0]?.name ?? null,
          source: jikan.source ?? null,
          synopsis: jikan.synopsis ?? ani?.description ?? null,
          type: jikan.type?.toLowerCase() ?? null,
          startDate: jikan.aired?.from ?? null,
          isHentai: genres.some((g) => g.toLowerCase() === "hentai"),
          airingStatus: jikan.status ?? null,
        };
        if (
          !nextAiringEpisode &&
          jikan.status?.toLowerCase().includes("airing") &&
          jikan.broadcast?.day
        ) {
          const computedAt = computeNextBroadcastAiringAt(
            jikan.broadcast.day,
            jikan.broadcast.time
          );
          if (computedAt) {
            nextAiringEpisode = { episode: null, airingAt: computedAt };
          }
        }
      }
    } catch {
      // handled below
    }
  }

  if (!anime) {
    return NextResponse.json(
      { error: "Anime não encontrado." },
      { status: 404 }
    );
  }

  const payload: AnimeDetailResponse = {
    anime,
    genres,
    meanScore,
    bannerImage: ani?.bannerImage ?? null,
    streamingLinks,
    nextAiringEpisode,
    related,
  };

  return NextResponse.json(payload, {
    headers: {
      "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=3600",
    },
  });
}
