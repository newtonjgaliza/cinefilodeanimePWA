"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Search, LogIn, LogOut, Crown, X } from "lucide-react";
import { useAuth } from "./AuthProvider";

interface NavbarProps {
  onSearch?: (query: string) => void;
  searchQuery?: string;
}

export function Navbar({ onSearch, searchQuery = "" }: NavbarProps) {
  const { user, isGuest, isPremium, signOut } = useAuth();
  const [localQuery, setLocalQuery] = useState(searchQuery);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch?.(localQuery.trim());
  };

  const handleClear = () => {
    setLocalQuery("");
    onSearch?.("");
  };

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-800/80 bg-[#0d0e12]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2.5">
          <div className="h-9 w-9 overflow-hidden rounded-xl border border-amber-400/30 bg-zinc-900">
            <Image
              src="/icons/Icon-192.png"
              alt="Cinéfilo de Anime"
              width={36}
              height={36}
              className="h-full w-full object-cover"
            />
          </div>
          <div className="hidden sm:block">
            <span className="text-base font-bold tracking-tight text-white">
              Cinéfilo de Anime
            </span>
            {isPremium && (
              <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-amber-400/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                <Crown className="h-3 w-3" /> Plus Ultra
              </span>
            )}
          </div>
        </Link>

        {onSearch && (
          <form
            onSubmit={handleSubmit}
            className="relative flex-1 max-w-md"
          >
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={localQuery}
              onChange={(e) => setLocalQuery(e.target.value)}
              placeholder="Buscar anime..."
              className="w-full rounded-xl border border-zinc-800 bg-zinc-900/80 py-2 pl-9 pr-8 text-sm text-zinc-100 placeholder-zinc-500 outline-none transition focus:border-amber-400/60 focus:ring-1 focus:ring-amber-400/30"
            />
            {localQuery && (
              <button
                type="button"
                onClick={handleClear}
                aria-label="Limpar busca"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-200"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </form>
        )}

        <div className="flex shrink-0 items-center gap-2">
          {isGuest ? (
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-amber-300"
            >
              <LogIn className="h-3.5 w-3.5" />
              Entrar
            </Link>
          ) : (
            <div className="flex items-center gap-2">
              <div className="hidden md:flex flex-col items-end">
                <span className="text-xs font-medium text-zinc-200 max-w-[140px] truncate">
                  {user?.displayName || user?.email}
                </span>
                <span className="text-[10px] text-zinc-400">
                  {isPremium ? "Plus Ultra" : "Conta Gratuita"}
                </span>
              </div>
              <button
                type="button"
                onClick={() => void signOut()}
                title="Sair"
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-300 transition hover:border-zinc-700 hover:text-white"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sair</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
