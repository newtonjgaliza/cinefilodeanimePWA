import { NextRequest, NextResponse } from "next/server";

function splitIntoChunks(text: string, maxLen = 450): string[] {
  const sentences = text.split(/(?<=[.!?])\s+/);
  const chunks: string[] = [];
  let current = "";

  for (const s of sentences) {
    if ((current + " " + s).trim().length <= maxLen) {
      current = (current + " " + s).trim();
    } else {
      if (current) chunks.push(current);
      if (s.length <= maxLen) {
        current = s;
      } else {
        chunks.push(s.slice(0, maxLen));
        current = s.slice(maxLen);
      }
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { text?: string };
    const text = body.text?.trim();
    if (!text) {
      return NextResponse.json({ translatedText: "" });
    }

    const chunks = splitIntoChunks(text);
    const translatedChunks = await Promise.all(
      chunks.map(async (chunk) => {
        const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
          chunk
        )}&langpair=en|pt-BR`;
        const res = await fetch(url);
        if (!res.ok) return chunk;
        const json = (await res.json()) as {
          responseData?: { translatedText?: string };
        };
        return json.responseData?.translatedText || chunk;
      })
    );

    return NextResponse.json({
      translatedText: translatedChunks.join(" "),
    });
  } catch {
    return NextResponse.json(
      { error: "Falha ao traduzir texto." },
      { status: 500 }
    );
  }
}
