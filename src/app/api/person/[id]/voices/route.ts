import { NextRequest, NextResponse } from "next/server";

export interface VoiceRoleItem {
  role: string;
  anime: {
    malId: number;
    title: string;
    imageUrl: string;
  };
  character: {
    malId: number;
    name: string;
    imageUrl: string;
  };
}

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const personId = Number(id);
  if (!personId || Number.isNaN(personId)) {
    return NextResponse.json({ roles: [] });
  }

  try {
    const res = await fetch(
      `https://api.jikan.moe/v4/people/${personId}/voices`,
      { signal: AbortSignal.timeout(6000) }
    );
    if (!res.ok) {
      return NextResponse.json({ roles: [] });
    }

    const json = (await res.json()) as {
      data?: Array<{
        role: string;
        anime: {
          mal_id: number;
          title: string;
          images?: { jpg?: { image_url?: string; large_image_url?: string } };
        };
        character: {
          mal_id: number;
          name: string;
          images?: { jpg?: { image_url?: string } };
        };
      }>;
    };

    const roles: VoiceRoleItem[] = (json.data ?? []).slice(0, 60).map((item) => ({
      role: item.role,
      anime: {
        malId: item.anime.mal_id,
        title: item.anime.title,
        imageUrl:
          item.anime.images?.jpg?.large_image_url ??
          item.anime.images?.jpg?.image_url ??
          "",
      },
      character: {
        malId: item.character.mal_id,
        name: item.character.name,
        imageUrl: item.character.images?.jpg?.image_url ?? "",
      },
    }));

    return NextResponse.json(
      { roles },
      {
        headers: {
          "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=86400",
        },
      }
    );
  } catch {
    return NextResponse.json({ roles: [] });
  }
}
