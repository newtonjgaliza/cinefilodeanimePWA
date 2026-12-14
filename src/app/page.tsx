import Image from "next/image";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
      <div className="max-w-md space-y-6">
        <div className="mx-auto flex h-24 w-24 items-center justify-center overflow-hidden rounded-3xl border border-amber-400/30 bg-zinc-900 shadow-lg shadow-amber-500/10">
          <Image
            src="/icons/Icon-192.png"
            alt="Cinéfilo de Anime"
            width={96}
            height={96}
            className="h-full w-full object-cover"
            priority
          />
        </div>

        <div className="space-y-2">
          <span className="inline-block rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-xs font-medium text-amber-300">
            Web &amp; PWA
          </span>
          <h1 className="text-3xl font-bold tracking-tight text-white">
            Cinéfilo de Anime
          </h1>
          <p className="text-sm leading-relaxed text-zinc-400">
            Versão Web/PWA em construção. Em breve você poderá acompanhar seus
            animes e mangás, visualizar estatísticas e gerar cards para redes
            sociais direto do navegador ou iPhone.
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 text-left text-xs text-zinc-400">
          <p className="font-semibold text-zinc-200">
            Como instalar no iPhone (iOS):
          </p>
          <p className="mt-1">
            Abra no Safari, toque em <span className="text-zinc-200">Compartilhar</span> e
            depois em <span className="text-zinc-200">Adicionar à Tela de Início</span>.
          </p>
        </div>
      </div>
    </main>
  );
}
