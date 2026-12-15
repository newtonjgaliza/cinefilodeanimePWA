import { NextRequest, NextResponse } from "next/server";
import type { Anime } from "@/types/anime";

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get("q")?.trim();
  if (!q || q.length < 2) {
    return NextResponse.json({ animes: [] });
  }

  try {
    const res = await fetch(
      `https://api.jikan.moe/v4/anime?q=${encodeURIComponent(q)}&limit=24&sfw=false`
    );

    if (!res.ok) {
      throw new Error(`Jikan search HTTP ${res.status}`);
    }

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
      }>;
    };

    const animes: Anime[] = (json.data ?? []).map((item) => ({
      malId: item.mal_id,
      titleJapanese: item.title ?? "",
      titleEnglish: item.title_english || item.title || "",
      imageUrl:
        item.images?.jpg?.large_image_url ?? item.images?.jpg?.image_url ?? "",
      season: item.season ?? null,
      year: item.year ?? null,
      episodes: item.episodes ?? null,
      studio: item.studios?.[0]?.name ?? null,
      source: item.source ?? null,
      synopsis: item.synopsis ?? null,
      type: item.type?.toLowerCase() ?? null,
      startDate: item.aired?.from ?? null,
      isHentai:
        item.genres?.some((g) => g.name.toLowerCase() === "hentai") ?? false,
      airingStatus: item.status ?? null,
    }));

    return NextResponse.json(
      { animes },
      {
        headers: {
          "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
        },
      }
    );
  } catch (err) {
    console.error("Erro na busca de animes:", err);
    return NextResponse.json(
      { error: "Erro ao buscar animes." },
      { status: 502 }
    );
  }
}
