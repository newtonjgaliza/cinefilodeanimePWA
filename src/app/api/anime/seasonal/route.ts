import { NextRequest, NextResponse } from "next/server";
import type { Anime, SeasonName } from "@/types/anime";

const MAL_CLIENT_ID =
  process.env.MAL_CLIENT_ID ?? "2ccca62433f91d447352403d0644fbaa";

const VALID_SEASONS = new Set<SeasonName>(["winter", "spring", "summer", "fall"]);

interface MalNode {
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
  broadcast?: { day_of_the_week?: string };
  genres?: Array<{ name: string }>;
  nsfw?: string;
  popularity?: number;
}

interface AniListMedia {
  idMal: number | null;
  popularity: number | null;
  isAdult: boolean | null;
  title?: { romaji?: string; english?: string; native?: string };
  coverImage?: { extraLarge?: string; large?: string };
  episodes?: number | null;
  format?: string | null;
  status?: string | null;
  season?: string | null;
  seasonYear?: number | null;
  startDate?: { year?: number | null; month?: number | null; day?: number | null };
  studios?: { nodes?: Array<{ name: string }> };
  description?: string | null;
}

function parseBroadcastDay(dayStr?: string | null): number | null {
  if (!dayStr) return null;
  const lower = dayStr.toLowerCase();
  if (lower.includes("monday")) return 1;
  if (lower.includes("tuesday")) return 2;
  if (lower.includes("wednesday")) return 3;
  if (lower.includes("thursday")) return 4;
  if (lower.includes("friday")) return 5;
  if (lower.includes("saturday")) return 6;
  if (lower.includes("sunday")) return 7;
  return null;
}

async function fetchMalSeasonal(
  year: number,
  season: SeasonName
): Promise<Anime[]> {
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
    "nsfw",
    "popularity",
  ].join(",");

  const url = `https://api.myanimelist.net/v2/anime/season/${year}/${season}?limit=200&sort=anime_num_list_users&fields=${fields}`;
  const res = await fetch(url, {
    headers: { "X-MAL-CLIENT-ID": MAL_CLIENT_ID },
  });

  if (!res.ok) {
    throw new Error(`MAL API HTTP ${res.status}`);
  }

  const json = (await res.json()) as { data?: Array<{ node: MalNode }> };
  const items = json.data ?? [];

  return items.map(({ node }) => {
    const isHentai =
      node.genres?.some((g) => g.name.toLowerCase() === "hentai") ?? false;
    return {
      malId: node.id,
      titleJapanese: node.title ?? "",
      titleEnglish: node.alternative_titles?.en || node.title || "",
      imageUrl:
        node.main_picture?.large ?? node.main_picture?.medium ?? "",
      season: node.start_season?.season ?? season,
      year: node.start_season?.year ?? year,
      episodes: node.num_episodes && node.num_episodes > 0 ? node.num_episodes : null,
      studio: node.studios?.[0]?.name ?? null,
      source: node.source ?? null,
      synopsis: node.synopsis ?? null,
      type: node.media_type ?? null,
      startDate: node.start_date ?? null,
      isHentai,
      airingStatus: node.status ?? null,
      broadcastDay: parseBroadcastDay(node.broadcast?.day_of_the_week),
      popularity: node.popularity ?? null,
    };
  });
}

async function fetchAniListSeasonal(
  year: number,
  season: SeasonName
): Promise<{ popularityMap: Map<number, number>; adultAnimes: Anime[] }> {
  const query = `
    query ($season: MediaSeason, $seasonYear: Int) {
      Page(page: 1, perPage: 50) {
        media(season: $season, seasonYear: $seasonYear, type: ANIME, sort: POPULARITY_DESC) {
          idMal
          popularity
          isAdult
          title { romaji english native }
          coverImage { extraLarge large }
          episodes
          format
          status
          season
          seasonYear
          startDate { year month day }
          studios(isMain: true) { nodes { name } }
          description(asHtml: false)
        }
      }
    }
  `;

  const popularityMap = new Map<number, number>();
  const adultAnimes: Anime[] = [];

  try {
    const res = await fetch("https://graphql.anilist.co", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        query,
        variables: { season: season.toUpperCase(), seasonYear: year },
      }),
    });

    if (!res.ok) return { popularityMap, adultAnimes };
    const json = (await res.json()) as {
      data?: { Page?: { media?: AniListMedia[] } };
    };
    const mediaList = json.data?.Page?.media ?? [];

    for (const m of mediaList) {
      if (!m.idMal) continue;
      if (m.popularity) {
        popularityMap.set(m.idMal, m.popularity);
      }
      if (m.isAdult) {
        const y = m.startDate?.year;
        const mo = m.startDate?.month;
        const d = m.startDate?.day;
        const startDate =
          y && mo && d
            ? `${y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`
            : null;
        adultAnimes.push({
          malId: m.idMal,
          titleJapanese: m.title?.romaji ?? m.title?.native ?? "",
          titleEnglish: m.title?.english ?? m.title?.romaji ?? "",
          imageUrl: m.coverImage?.extraLarge ?? m.coverImage?.large ?? "",
          season: m.season?.toLowerCase() ?? season,
          year: m.seasonYear ?? year,
          episodes: m.episodes ?? null,
          studio: m.studios?.nodes?.[0]?.name ?? null,
          synopsis: m.description ?? null,
          type: m.format?.toLowerCase() ?? "ova",
          startDate,
          isHentai: true,
          popularity: m.popularity ?? 0,
        });
      }
    }
  } catch {
    // Non-fatal: AniList enrichment is optional
  }

  return { popularityMap, adultAnimes };
}

async function fetchJikanSeasonal(
  year: number,
  season: SeasonName
): Promise<Anime[]> {
  const url = `https://api.jikan.moe/v4/seasons/${year}/${season}?limit=25`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Jikan HTTP ${res.status}`);

  const json = (await res.json()) as {
    data?: Array<{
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
      broadcast?: { day?: string };
      members?: number;
    }>;
  };

  return (json.data ?? []).map((item) => ({
    malId: item.mal_id,
    titleJapanese: item.title ?? "",
    titleEnglish: item.title_english || item.title || "",
    imageUrl:
      item.images?.jpg?.large_image_url ?? item.images?.jpg?.image_url ?? "",
    season: item.season ?? season,
    year: item.year ?? year,
    episodes: item.episodes ?? null,
    studio: item.studios?.[0]?.name ?? null,
    source: item.source ?? null,
    synopsis: item.synopsis ?? null,
    type: item.type?.toLowerCase() ?? null,
    startDate: item.aired?.from ?? null,
    isHentai:
      item.genres?.some((g) => g.name.toLowerCase() === "hentai") ?? false,
    airingStatus: item.status ?? null,
    broadcastDay: parseBroadcastDay(item.broadcast?.day),
    popularity: item.members ?? null,
  }));
}

export async function GET(request: NextRequest) {
  const yearParam = Number(request.nextUrl.searchParams.get("year"));
  const seasonParam = request.nextUrl.searchParams.get("season") as SeasonName | null;

  if (!yearParam || !seasonParam || !VALID_SEASONS.has(seasonParam)) {
    return NextResponse.json(
      { error: "Parâmetros year e season inválidos." },
      { status: 400 }
    );
  }

  try {
    const [malResult, aniListResult] = await Promise.allSettled([
      fetchMalSeasonal(yearParam, seasonParam),
      fetchAniListSeasonal(yearParam, seasonParam),
    ]);

    let baseAnimes: Anime[] = [];
    if (malResult.status === "fulfilled") {
      baseAnimes = malResult.value;
    } else {
      baseAnimes = await fetchJikanSeasonal(yearParam, seasonParam);
    }

    if (aniListResult.status === "fulfilled") {
      const { popularityMap, adultAnimes } = aniListResult.value;
      const existingIds = new Set(baseAnimes.map((a) => a.malId));

      for (const adult of adultAnimes) {
        if (!existingIds.has(adult.malId)) {
          baseAnimes.push(adult);
          existingIds.add(adult.malId);
        }
      }

      baseAnimes.sort((a, b) => {
        const popA = popularityMap.get(a.malId) ?? 0;
        const popB = popularityMap.get(b.malId) ?? 0;
        if (popA !== popB) return popB - popA;
        return (a.popularity ?? 999999) - (b.popularity ?? 999999);
      });
    }

    return NextResponse.json(
      { animes: baseAnimes },
      {
        headers: {
          "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=7200",
        },
      }
    );
  } catch (err) {
    console.error("Erro ao buscar temporada:", err);
    return NextResponse.json(
      { error: "Falha ao carregar catálogo sazonal." },
      { status: 502 }
    );
  }
}
