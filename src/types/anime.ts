export type AnimeStatus = "watching" | "completed" | "dropped";

export type SeasonName = "winter" | "spring" | "summer" | "fall";

export interface SeasonOption {
  label: string;
  season: SeasonName;
  year: number;
  isCurrent: boolean;
}

export interface Anime {
  malId: number;
  titleJapanese: string;
  titleEnglish: string;
  imageUrl: string;
  season?: string | null;
  year?: number | null;
  episodes?: number | null;
  studio?: string | null;
  source?: string | null;
  synopsis?: string | null;
  streaming?: string | null;
  type?: string | null;
  startDate?: string | null;
  isHentai?: boolean;
  airingStatus?: string | null;
  broadcastDay?: number | null;
  isBroadcastLocal?: boolean;
  popularity?: number | null;
}
