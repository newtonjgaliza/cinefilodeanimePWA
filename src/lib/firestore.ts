import {
  collection,
  doc,
  onSnapshot,
  setDoc,
  deleteDoc,
  addDoc,
  serverTimestamp,
  type Unsubscribe,
} from "firebase/firestore";
import { db } from "./firebase";
import type { Anime, AnimeStatus } from "@/types/anime";

export interface SavedAnime extends Anime {
  status: AnimeStatus;
}

export interface UserAnimesSnapshot {
  statusMap: Record<number, AnimeStatus>;
  savedAnimes: SavedAnime[];
  rawCount: number;
}

export function subscribeUserAnimes(
  userId: string,
  onUpdate: (data: UserAnimesSnapshot) => void,
  onError?: (message: string) => void
): Unsubscribe {
  const animesRef = collection(db, "users", userId, "animes");
  return onSnapshot(
    animesRef,
    (snapshot) => {
      const statusMap: Record<number, AnimeStatus> = {};
      const savedAnimes: SavedAnime[] = [];

      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        const malId = Number(data?.malId ?? docSnap.id);
        const status = data?.status as string | undefined;

        if (
          !Number.isNaN(malId) &&
          malId > 0 &&
          (status === "watching" || status === "completed" || status === "dropped")
        ) {
          statusMap[malId] = status;
          savedAnimes.push({
            malId,
            status,
            titleJapanese:
              (data?.titleJapanese as string) ??
              (data?.title_japanese as string) ??
              "",
            titleEnglish:
              (data?.titleEnglish as string) ??
              (data?.title as string) ??
              "",
            imageUrl: (data?.imageUrl as string) ?? "",
            season: (data?.season as string | null) ?? null,
            year: (data?.year as number | null) ?? null,
            episodes: (data?.episodes as number | null) ?? null,
            studio: (data?.studio as string | null) ?? null,
            source: (data?.source as string | null) ?? null,
            startDate:
              (data?.startDate as string | null) ??
              (data?.start_date as string | null) ??
              null,
            airingStatus:
              (data?.airingStatus as string | null) ??
              (data?.airing_status as string | null) ??
              null,
            broadcastDay:
              (data?.broadcastDay as number | null) ??
              (data?.broadcast_day as number | null) ??
              null,
            isBroadcastLocal:
              (data?.isBroadcastLocal as boolean) ??
              (data?.is_broadcast_local as boolean) ??
              false,
          });
        }
      });

      onUpdate({ statusMap, savedAnimes, rawCount: snapshot.size });
    },
    (error) => {
      console.error("Erro ao escutar animes no Firestore:", error);
      onError?.(error.message);
    }
  );
}

export async function saveAnimeStatus(
  userId: string,
  anime: Anime,
  status: AnimeStatus
): Promise<void> {
  const animeRef = doc(db, "users", userId, "animes", String(anime.malId));
  await setDoc(
    animeRef,
    {
      malId: anime.malId,
      titleJapanese: anime.titleJapanese,
      titleEnglish: anime.titleEnglish,
      imageUrl: anime.imageUrl,
      season: anime.season ?? null,
      year: anime.year ?? null,
      episodes: anime.episodes ?? null,
      studio: anime.studio ?? null,
      source: anime.source ?? null,
      status,
      startDate: anime.startDate ?? null,
      airingStatus: anime.airingStatus ?? null,
      broadcastDay: anime.broadcastDay ?? null,
      isBroadcastLocal: anime.isBroadcastLocal ?? false,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );

  const title =
    anime.titleEnglish?.trim() || anime.titleJapanese?.trim() || `Anime #${anime.malId}`;
  await addDoc(collection(db, "users", userId, "activity_log"), {
    type: "status_change",
    malId: anime.malId,
    animeTitle: title,
    details: { status },
    timestamp: serverTimestamp(),
  });
}

export async function removeAnimeStatus(
  userId: string,
  malId: number
): Promise<void> {
  const animeRef = doc(db, "users", userId, "animes", String(malId));
  await deleteDoc(animeRef);
}
