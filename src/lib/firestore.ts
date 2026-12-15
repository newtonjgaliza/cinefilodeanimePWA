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

export function subscribeUserAnimesStatus(
  userId: string,
  onUpdate: (statusMap: Record<number, AnimeStatus>) => void
): Unsubscribe {
  const animesRef = collection(db, "users", userId, "animes");
  return onSnapshot(
    animesRef,
    (snapshot) => {
      const statusMap: Record<number, AnimeStatus> = {};
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        const malId = Number(docSnap.id);
        const status = data?.status as AnimeStatus | undefined;
        if (!Number.isNaN(malId) && status) {
          statusMap[malId] = status;
        }
      });
      onUpdate(statusMap);
    },
    (error) => {
      console.error("Erro ao escutar status dos animes no Firestore:", error);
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
