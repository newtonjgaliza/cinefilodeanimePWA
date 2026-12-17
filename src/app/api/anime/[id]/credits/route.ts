import { NextRequest, NextResponse } from "next/server";

export interface CharacterItem {
  id: number;
  name: string;
  role: string;
  imageUrl: string;
  voiceActor?: {
    id: number;
    name: string;
    imageUrl: string;
  } | null;
}

export interface StaffItem {
  id: number;
  name: string;
  positions: string[];
  imageUrl: string;
}

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const malId = Number(id);
  if (!malId || Number.isNaN(malId)) {
    return NextResponse.json({ characters: [], staff: [] });
  }

  const [charsRes, staffRes] = await Promise.allSettled([
    fetch(`https://api.jikan.moe/v4/anime/${malId}/characters`, {
      signal: AbortSignal.timeout(6000),
    }),
    fetch(`https://api.jikan.moe/v4/anime/${malId}/staff`, {
      signal: AbortSignal.timeout(6000),
    }),
  ]);

  let characters: CharacterItem[] = [];
  let staff: StaffItem[] = [];

  if (charsRes.status === "fulfilled" && charsRes.value.ok) {
    const json = (await charsRes.value.json()) as {
      data?: Array<{
        character: {
          mal_id: number;
          name: string;
          images?: { jpg?: { image_url?: string } };
        };
        role: string;
        voice_actors?: Array<{
          person: {
            mal_id: number;
            name: string;
            images?: { jpg?: { image_url?: string } };
          };
          language: string;
        }>;
      }>;
    };
    characters = (json.data ?? []).slice(0, 20).map((item) => {
      const jpVa = item.voice_actors?.find(
        (va) => va.language?.toLowerCase() === "japanese"
      );
      return {
        id: item.character.mal_id,
        name: item.character.name,
        role: item.role,
        imageUrl: item.character.images?.jpg?.image_url ?? "",
        voiceActor: jpVa
          ? {
              id: jpVa.person.mal_id,
              name: jpVa.person.name,
              imageUrl: jpVa.person.images?.jpg?.image_url ?? "",
            }
          : null,
      };
    });
  }

  if (staffRes.status === "fulfilled" && staffRes.value.ok) {
    const json = (await staffRes.value.json()) as {
      data?: Array<{
        person: {
          mal_id: number;
          name: string;
          images?: { jpg?: { image_url?: string } };
        };
        positions?: string[];
      }>;
    };
    staff = (json.data ?? []).slice(0, 15).map((item) => ({
      id: item.person.mal_id,
      name: item.person.name,
      positions: item.positions ?? [],
      imageUrl: item.person.images?.jpg?.image_url ?? "",
    }));
  }

  return NextResponse.json(
    { characters, staff },
    {
      headers: {
        "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=86400",
      },
    }
  );
}
