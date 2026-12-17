"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from "react";
import {
  onAuthStateChanged,
  signOut as firebaseSignOut,
  type User,
} from "firebase/auth";
import { auth } from "@/lib/firebase";
import {
  subscribeUserAnimes,
  saveAnimeStatus,
  removeAnimeStatus,
  checkIsAdmin,
  type SavedAnime,
} from "@/lib/firestore";
import { checkPremiumStatus } from "@/lib/monetization";
import type { Anime, AnimeStatus } from "@/types/anime";

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  isGuest: boolean;
  isPremium: boolean;
  isAdmin: boolean;
  userAnimesStatus: Record<number, AnimeStatus>;
  userAnimes: SavedAnime[];
  syncDebug: { rawCount: number; error: string | null };
  setAnimeStatus: (anime: Anime, status: AnimeStatus | null) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  loading: true,
  isGuest: true,
  isPremium: false,
  isAdmin: false,
  userAnimesStatus: {},
  userAnimes: [],
  syncDebug: { rawCount: 0, error: null },
  setAnimeStatus: async () => {},
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isPremium, setIsPremium] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [userAnimesStatus, setUserAnimesStatus] = useState<
    Record<number, AnimeStatus>
  >({});
  const [userAnimes, setUserAnimes] = useState<SavedAnime[]>([]);
  const [syncDebug, setSyncDebug] = useState<{
    rawCount: number;
    error: string | null;
  }>({ rawCount: 0, error: null });

  useEffect(() => {
    let unsubFirestore: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setLoading(false);

      if (unsubFirestore) {
        unsubFirestore();
        unsubFirestore = null;
      }

      if (currentUser && !currentUser.isAnonymous) {
        unsubFirestore = subscribeUserAnimes(
          currentUser.uid,
          ({ statusMap, savedAnimes, rawCount }) => {
            setUserAnimesStatus(statusMap);
            setUserAnimes(savedAnimes);
            setSyncDebug({ rawCount, error: null });
          },
          (errMsg) => {
            setSyncDebug({ rawCount: 0, error: errMsg });
          }
        );
        const [sub, admin] = await Promise.all([
          checkPremiumStatus(currentUser.uid),
          checkIsAdmin(currentUser.uid),
        ]);
        setIsPremium(sub.isPremium);
        setIsAdmin(admin);
      } else {
        setUserAnimesStatus({});
        setUserAnimes([]);
        setSyncDebug({ rawCount: 0, error: null });
        setIsPremium(false);
        setIsAdmin(false);
      }
    });

    return () => {
      unsubAuth();
      if (unsubFirestore) unsubFirestore();
    };
  }, []);

  const setAnimeStatus = useCallback(
    async (anime: Anime, status: AnimeStatus | null) => {
      if (!user || user.isAnonymous) {
        throw new Error("AUTH_REQUIRED");
      }
      if (status === null) {
        await removeAnimeStatus(user.uid, anime.malId);
      } else {
        await saveAnimeStatus(user.uid, anime, status);
      }
    },
    [user]
  );

  const signOut = useCallback(async () => {
    await firebaseSignOut(auth);
  }, []);

  const isGuest = !user || user.isAnonymous;

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isGuest,
        isPremium,
        isAdmin,
        userAnimesStatus,
        userAnimes,
        syncDebug,
        setAnimeStatus,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
