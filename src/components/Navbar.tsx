"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import {
  Menu,
  X,
  User,
  Calendar,
  BookOpen,
  Mic,
  Building2,
  ArrowUpDown,
  LogOut,
  LogIn,
  Crown,
} from "lucide-react";
import { useAuth } from "./AuthProvider";

export function Navbar() {
  const { user, isGuest, isPremium, syncDebug, userAnimes, signOut } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const upcomingItems = [
    { label: "Perfil", Icon: User },
    { label: "Agenda", Icon: Calendar },
    { label: "Mangá", Icon: BookOpen },
    { label: "Dubladores/Personagens", Icon: Mic },
    { label: "Estúdios", Icon: Building2 },
    { label: "Sincronização MAL", Icon: ArrowUpDown },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 bg-[#0c0e13]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Abrir menu"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-[#4ADE80] transition hover:bg-[#0F291A]"
          >
            <Menu className="h-6 w-6" strokeWidth={2.4} />
          </button>

          <Link href="/" className="flex items-center gap-2.5">
            <div className="h-9 w-9 overflow-hidden rounded-full border border-[#22C55E]/50 bg-[#0F291A] shadow-[0_0_12px_rgba(74,222,128,0.2)]">
              <Image
                src="/icons/Icon-192.png"
                alt="Cinéfilo de Anime"
                width={36}
                height={36}
                className="h-full w-full object-cover"
              />
            </div>
            <div className="flex flex-col items-center leading-none">
              <span className="text-sm font-extrabold tracking-[0.18em] text-white">
                CINÉFILO
              </span>
              <span className="mt-0.5 text-[9px] font-semibold tracking-[0.22em] text-[#86EFAC]/80">
                — DE ANIME —
              </span>
            </div>
          </Link>
        </div>
      </header>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-72 max-w-[82vw] flex-col border-r border-[#232732] bg-[#0E1116] shadow-2xl">
            <div className="relative flex flex-col items-center justify-center border-b border-[#232732] bg-gradient-to-b from-[#0F291A]/50 to-[#0E1116] px-5 py-7">
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Fechar menu"
                className="absolute right-3 top-3 rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>

              <div className="h-16 w-16 overflow-hidden rounded-full border-2 border-[#4ADE80]/60 bg-[#0F291A] shadow-[0_0_24px_rgba(74,222,128,0.28)]">
                <Image
                  src="/icons/Icon-192.png"
                  alt="Cinéfilo de Anime"
                  width={64}
                  height={64}
                  className="h-full w-full object-cover"
                />
              </div>

              {!isGuest && (
                <div className="mt-3 text-center">
                  <p className="text-sm font-semibold text-white">
                    {user?.displayName || user?.email}
                  </p>
                  {isPremium ? (
                    <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#0F291A] border border-[#4ADE80]/40 px-2.5 py-0.5 text-[10px] font-semibold text-[#4ADE80]">
                      <Crown className="h-3 w-3" /> Plus Ultra
                    </span>
                  ) : (
                    <p className="text-[11px] text-[#8B92A0]">Conta Gratuita</p>
                  )}
                  <p className="mt-1.5 font-mono text-[10px] text-[#8B92A0] break-all">
                    UID: {user?.uid}
                  </p>
                  <p className="font-mono text-[10px] text-[#8B92A0]">
                    Sync: {userAnimes.length}/{syncDebug.rawCount} docs
                    {syncDebug.error ? ` • Erro: ${syncDebug.error}` : ""}
                  </p>
                </div>
              )}
            </div>

            <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
              {upcomingItems.map(({ label, Icon }) => (
                <div
                  key={label}
                  className="flex items-center justify-between rounded-xl px-3 py-3 text-sm font-medium text-white/80"
                >
                  <div className="flex items-center gap-3.5">
                    <Icon className="h-5 w-5 text-[#4ADE80]" strokeWidth={1.9} />
                    <span>{label}</span>
                  </div>
                  <span className="rounded-md bg-[#13161D] px-1.5 py-0.5 text-[10px] text-[#8B92A0]">
                    Em breve
                  </span>
                </div>
              ))}

              <div className="my-2 border-t border-[#232732]" />

              {isGuest ? (
                <Link
                  href="/login"
                  onClick={() => setDrawerOpen(false)}
                  className="flex items-center gap-3.5 rounded-xl px-3 py-3 text-sm font-semibold text-[#4ADE80] transition hover:bg-[#0F291A]"
                >
                  <LogIn className="h-5 w-5" strokeWidth={2} />
                  <span>Entrar / Criar Conta</span>
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    void signOut();
                  }}
                  className="flex w-full items-center gap-3.5 rounded-xl px-3 py-3 text-left text-sm font-medium text-white transition hover:bg-[#13161D]"
                >
                  <LogOut className="h-5 w-5 text-[#4ADE80]" strokeWidth={1.9} />
                  <span>Sair</span>
                </button>
              )}
            </nav>
          </aside>
        </div>
      )}
    </>
  );
}
