import {
  collection,
  doc,
  getDoc,
  getDocs,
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

export interface UserAnimeDetail {
  status?: AnimeStatus | "none";
  watchedEpisodes: number;
  userScore: number;
}

export interface AnimeImpression {
  episode: number;
  text: string;
  isFirst: boolean;
  createdAt: string;
}

export async function checkIsAdmin(userId: string): Promise<boolean> {
  try {
    const snap = await getDoc(doc(db, "users", userId));
    return snap.exists() && snap.data()?.isAdmin === true;
  } catch {
    return false;
  }
}

export async function getUserAnimeDetail(
  userId: string,
  malId: number
): Promise<UserAnimeDetail> {
  try {
    const snap = await getDoc(doc(db, "users", userId, "animes", String(malId)));
    if (!snap.exists()) {
      return { status: "none", watchedEpisodes: 0, userScore: 0 };
    }
    const data = snap.data();
    return {
      status: (data?.status as AnimeStatus) ?? "none",
      watchedEpisodes: Number(data?.watchedEpisodes ?? 0),
      userScore: Number(data?.userScore ?? 0),
    };
  } catch {
    return { status: "none", watchedEpisodes: 0, userScore: 0 };
  }
}

export async function updateWatchedEpisodes(
  userId: string,
  malId: number,
  animeTitle: string,
  watchedEpisodes: number
): Promise<void> {
  await setDoc(
    doc(db, "users", userId, "animes", String(malId)),
    {
      malId,
      watchedEpisodes,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
  await addDoc(collection(db, "users", userId, "activity_log"), {
    type: "episode_watch",
    malId,
    animeTitle,
    details: { watchedEpisodes },
    timestamp: serverTimestamp(),
  });
}

export async function updateUserScore(
  userId: string,
  malId: number,
  animeTitle: string,
  userScore: number
): Promise<void> {
  await setDoc(
    doc(db, "users", userId, "animes", String(malId)),
    {
      malId,
      userScore,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
  await addDoc(collection(db, "users", userId, "activity_log"), {
    type: "score_update",
    malId,
    animeTitle,
    details: { userScore },
    timestamp: serverTimestamp(),
  });
}

export async function getAnimeImpressions(
  userId: string,
  malId: number
): Promise<AnimeImpression[]> {
  try {
    const snap = await getDocs(
      collection(db, "users", userId, "animes", String(malId), "impressions")
    );
    const list: AnimeImpression[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        episode: Number(data?.episode ?? d.id ?? 1),
        text: String(data?.text ?? ""),
        isFirst: Boolean(data?.isFirst ?? false),
        createdAt: String(data?.createdAt ?? ""),
      };
    });
    return list.sort((a, b) => b.episode - a.episode);
  } catch {
    return [];
  }
}

export async function saveAnimeImpression(
  userId: string,
  malId: number,
  animeTitle: string,
  impression: { episode: number; text: string; isFirst: boolean }
): Promise<void> {
  await setDoc(
    doc(
      db,
      "users",
      userId,
      "animes",
      String(malId),
      "impressions",
      String(impression.episode)
    ),
    {
      episode: impression.episode,
      text: impression.text,
      isFirst: impression.isFirst,
      createdAt: new Date().toISOString(),
    }
  );
  await setDoc(
    doc(db, "users", userId, "animes", String(malId)),
    { updatedAt: serverTimestamp() },
    { merge: true }
  );
  await addDoc(collection(db, "users", userId, "activity_log"), {
    type: "impression_add",
    malId,
    animeTitle,
    details: { episode: impression.episode, text: impression.text },
    timestamp: serverTimestamp(),
  });
}

export async function deleteAnimeImpression(
  userId: string,
  malId: number,
  episode: number
): Promise<void> {
  await deleteDoc(
    doc(
      db,
      "users",
      userId,
      "animes",
      String(malId),
      "impressions",
      String(episode)
    )
  );
}

export async function getTranslatedSynopsis(
  malId: number
): Promise<string | null> {
  try {
    const snap = await getDoc(doc(db, "translations", `anime_${malId}`));
    if (snap.exists()) {
      return (snap.data()?.synopsis_pt as string) ?? null;
    }
    return null;
  } catch {
    return null;
  }
}

export async function saveTranslatedSynopsis(
  malId: number,
  originalText: string,
  translatedText: string
): Promise<void> {
  await setDoc(doc(db, "translations", `anime_${malId}`), {
    malId,
    type: "anime",
    synopsis_en: originalText,
    synopsis_pt: translatedText,
    updatedAt: serverTimestamp(),
  });
}
