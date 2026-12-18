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

async function fetchAniListCredits(malId: number): Promise<{
  characters: CharacterItem[];
  staff: StaffItem[];
}> {
  const query = `
    query ($idMal: Int) {
      Media(idMal: $idMal, type: ANIME) {
        characters(sort: ROLE, page: 1, perPage: 20) {
          edges {
            role
            node {
              id
              name { full }
              image { large medium }
            }
            voiceActors(language: JAPANESE) {
              id
              name { full }
              image { large medium }
            }
          }
        }
        staff(page: 1, perPage: 15) {
          edges {
            role
            node {
              id
              name { full }
              image { large medium }
            }
          }
        }
      }
    }
  `;

  try {
    const res = await fetch("https://graphql.anilist.co", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "User-Agent": "CinefiloDeAnimePWA/1.0",
      },
      body: JSON.stringify({ query, variables: { idMal: malId } }),
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return { characters: [], staff: [] };

    const json = (await res.json()) as {
      data?: {
        Media?: {
          characters?: {
            edges?: Array<{
              role?: string;
              node?: {
                id: number;
                name?: { full?: string };
                image?: { large?: string; medium?: string };
              };
              voiceActors?: Array<{
                id: number;
                name?: { full?: string };
                image?: { large?: string; medium?: string };
              }>;
            }>;
          };
          staff?: {
            edges?: Array<{
              role?: string;
              node?: {
                id: number;
                name?: { full?: string };
                image?: { large?: string; medium?: string };
              };
            }>;
          };
        };
      };
    };

    const media = json.data?.Media;
    if (!media) return { characters: [], staff: [] };

    const characters: CharacterItem[] = (media.characters?.edges ?? [])
      .filter((e) => e.node)
      .map((e) => {
        const va = e.voiceActors?.[0];
        return {
          id: e.node!.id,
          name: e.node!.name?.full ?? "",
          role:
            e.role === "MAIN"
              ? "Main"
              : e.role === "SUPPORTING"
                ? "Supporting"
                : e.role ?? "Supporting",
          imageUrl: e.node!.image?.large ?? e.node!.image?.medium ?? "",
          voiceActor: va
            ? {
                id: va.id,
                name: va.name?.full ?? "",
                imageUrl: va.image?.large ?? va.image?.medium ?? "",
              }
            : null,
        };
      });

    const staff: StaffItem[] = (media.staff?.edges ?? [])
      .filter((e) => e.node)
      .map((e) => ({
        id: e.node!.id,
        name: e.node!.name?.full ?? "",
        positions: e.role ? [e.role] : [],
        imageUrl: e.node!.image?.large ?? e.node!.image?.medium ?? "",
      }));

    return { characters, staff };
  } catch {
    return { characters: [], staff: [] };
  }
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

  const [charsRes, staffRes, aniRes] = await Promise.allSettled([
    fetch(`https://api.jikan.moe/v4/anime/${malId}/characters`, {
      headers: { "User-Agent": "CinefiloDeAnimePWA/1.0" },
      signal: AbortSignal.timeout(3500),
    }),
    fetch(`https://api.jikan.moe/v4/anime/${malId}/staff`, {
      headers: { "User-Agent": "CinefiloDeAnimePWA/1.0" },
      signal: AbortSignal.timeout(3500),
    }),
    fetchAniListCredits(malId),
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

  if (aniRes.status === "fulfilled") {
    if (characters.length === 0) characters = aniRes.value.characters;
    if (staff.length === 0) staff = aniRes.value.staff;
  }

  const hasData = characters.length > 0 || staff.length > 0;

  return NextResponse.json(
    { characters, staff },
    {
      headers: {
        "Cache-Control": hasData
          ? "public, s-maxage=86400, stale-while-revalidate=86400"
          : "no-store",
      },
    }
  );
}
