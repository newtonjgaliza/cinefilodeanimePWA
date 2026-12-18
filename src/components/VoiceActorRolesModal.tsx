"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Search, X } from "lucide-react";
import type { VoiceRoleItem } from "@/app/api/person/[id]/voices/route";

interface VoiceActorRolesModalProps {
  actor: {
    id: number;
    name: string;
    imageUrl: string;
  } | null;
  onClose: () => void;
}

export function VoiceActorRolesModal({
  actor,
  onClose,
}: VoiceActorRolesModalProps) {
  const [roles, setRoles] = useState<VoiceRoleItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!actor) return;
    let cancelled = false;

    fetch(`/api/person/${actor.id}/voices`)
      .then((r) => (r.ok ? (r.json() as Promise<{ roles?: VoiceRoleItem[] }>) : { roles: [] }))
      .then((data) => {
        if (!cancelled) {
          setRoles(data.roles ?? []);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setRoles([]);
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [actor]);

  const filteredRoles = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return roles;
    return roles.filter(
      (r) =>
        r.anime.title.toLowerCase().includes(q) ||
        r.character.name.toLowerCase().includes(q)
    );
  }, [roles, query]);

  if (!actor) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-xs"
        onClick={onClose}
      />

      <div className="relative z-10 flex max-h-[85vh] w-full max-w-lg flex-col rounded-t-3xl border border-[#232732] bg-[#141720] shadow-2xl sm:rounded-3xl">
        <div className="mx-auto mt-3 h-1 w-10 rounded-full bg-zinc-600 sm:hidden" />

        <div className="flex items-center justify-between gap-3 border-b border-[#232732] px-5 py-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-12 w-12 shrink-0 overflow-hidden rounded-full border border-[#4ADE80]/40 bg-[#0C0E13]">
              {actor.imageUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={actor.imageUrl}
                  alt={actor.name}
                  className="h-full w-full object-cover"
                />
              )}
            </div>
            <div className="min-w-0">
              <h3 className="truncate text-base font-bold text-white">
                {actor.name}
              </h3>
              <p className="text-xs text-[#8B92A0]">
                Dublador(a) Japonês(a) • Papéis
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="rounded-lg p-1.5 text-[#8B92A0] hover:bg-zinc-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-5 pt-4 pb-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8B92A0]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="anime/personagem"
              className="w-full rounded-2xl border border-[#232732] bg-[#0C0E13] py-2.5 pl-10 pr-4 text-sm text-white placeholder-[#8B92A0] outline-none focus:border-[#4ADE80]"
            />
          </div>
        </div>

        <div className="flex-1 space-y-2.5 overflow-y-auto px-5 pb-6 pt-2">
          {loading && roles.length === 0 ? (
            Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="h-16 animate-pulse rounded-2xl bg-[#0C0E13]"
              />
            ))
          ) : filteredRoles.length === 0 ? (
            <p className="py-6 text-center text-xs text-[#8B92A0]">
              Nenhum papel encontrado.
            </p>
          ) : (
            filteredRoles.map((item, idx) => (
              <Link
                key={`${item.anime.malId}-${item.character.malId}-${idx}`}
                href={`/anime/${item.anime.malId}`}
                onClick={onClose}
                className="flex items-center justify-between gap-3 rounded-2xl border border-[#232732] bg-[#0C0E13] p-2.5 transition hover:border-[#4ADE80]/50"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <div className="h-14 w-10 shrink-0 overflow-hidden rounded-lg bg-zinc-900">
                    {item.anime.imageUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.anime.imageUrl}
                        alt={item.anime.title}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="line-clamp-2 text-xs font-bold text-white">
                      {item.anime.title}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#8B92A0]">
                      {item.role}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <span className="max-w-[90px] truncate text-right text-[11px] text-zinc-300">
                    {item.character.name}
                  </span>
                  <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-zinc-900">
                    {item.character.imageUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.character.imageUrl}
                        alt={item.character.name}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    )}
                  </div>
                </div>
              </Link>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
