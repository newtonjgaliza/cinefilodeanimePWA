# Dev Log - Cinéfilo de Anime (PWA)

Histórico de desenvolvimento do aplicativo web/PWA **Cinéfilo de Anime**, organizado por dia e turno.

---

## 14/12/2026

### Noite
* **Planejamento de Arquitetura e Hospedagem:**
  - Definição da arquitetura web/PWA para espelhar e adaptar o aplicativo Flutter **Cinéfilo de Anime** (incluindo suporte a iOS via PWA).
  - Escolha da stack **Next.js (TypeScript) + Tailwind CSS + PWA** e comparação entre Vercel e **Cloudflare Pages/Workers** para viabilizar monetização sem restrições de plano gratuito.
* **Criação e Estruturação do Projeto PWA (`Next.js` + `Cloudflare Workers`):**
  - Inicialização do projeto `cinefilodeanime-pwa` com **Next.js 16.5.1**, **React 19.3.1**, **TypeScript** e **Tailwind CSS v4**.
  - Configuração de deploy serverless na edge da Cloudflare utilizando `@opennextjs/cloudflare` e `wrangler` (`open-next.config.ts`, `wrangler.jsonc`, `next.config.ts`).
  - Configuração de PWA com manifesto dinâmico (`src/app/manifest.ts`), Service Worker (`public/sw.js`) e registro automático no cliente (`src/components/ServiceWorkerRegister.tsx`).
* **Identidade Visual e Ícones Oficiais:**
  - Substituição dos ícones padrão pelos ícones oficiais do **Cinéfilo de Anime** em `public/favicon.png` e `public/icons/` (`Icon-192.png`, `Icon-512.png`, `Icon-maskable-192.png` e `Icon-maskable-512.png`).
* **Fase 1 — Autenticação, Sincronização Firestore e Monetização:**
  - **Firebase & Auth (`src/lib/firebase.ts`, `src/components/AuthProvider.tsx`, `src/app/login/page.tsx`):**
    - Configuração do SDK do Firebase e contexto global `AuthProvider` para gerenciar sessão, estado de visitante (`isGuest`) e sincronização em tempo real.
    - Criação da tela de login e cadastro (`/login`) com suporte a e-mail/senha, criação de conta e **Google Sign-In**.
  - **Sincronização em Tempo Real (`src/lib/firestore.ts`):**
    - Implementação de `subscribeUserAnimes`, `saveAnimeStatus` e `removeAnimeStatus` escutando `/users/{userId}/animes` no Firestore para manter os status (`watching`, `completed`, `dropped`) sincronizados com o aplicativo mobile.
  - **Monetização Web & Plus Ultra (`src/lib/monetization.ts`, `src/app/api/monetization/status/route.ts`, `src/components/AdBanner.tsx`):**
    - Criação da rota `/api/monetization/status` para consultar o entitlement `premium` na API REST da **RevenueCat**, com fallback para os campos `isPremium` e `isAdmin` no documento do usuário no Firestore.
    - Implementação do componente `AdBanner` preparado para Google AdSense, ocultado automaticamente para assinantes Plus Ultra.
* **Catálogo Sazonal, Busca e Feed Principal:**
  - **APIs Server-Side (`src/app/api/anime/seasonal/route.ts`, `src/app/api/anime/search/route.ts`):**
    - Implementação do endpoint `/api/anime/seasonal` combinando dados da API v2 do **MyAnimeList** e GraphQL da **AniList** (incluindo mapeamento de dias de transmissão e títulos adultos).
    - Implementação do endpoint `/api/anime/search` utilizando a API **Jikan v4** com cache HTTP (`s-maxage=300, stale-while-revalidate=600`).
  - **Componentes de Interface (`src/components/Navbar.tsx`, `src/components/SeasonalFeed.tsx`, `src/components/AnimeCard.tsx`, `src/types/anime.ts`):**
    - Criação do feed sazonal com seletor de temporadas, busca por nome, categorização (`TV_NEW`, `CONTINUING`, `ONA`, `OVA`, `MOVIE`, `SPECIAL`, `HENTAI`) e marcação rápida de status nos cards.
    - Adição do menu lateral (Drawer) na `Navbar` listando as rotas planejadas do ecossistema (Perfil, Agenda, Mangá, Dubladores/Personagens, Estúdios e Sincronização MAL).
* **Correção nos Filtros de Status Entre Temporadas:**
  - Ajuste em `SeasonalFeed.tsx`, `AuthProvider.tsx` e `firestore.ts` para que os filtros de status (*Assistindo*, *Completado*, *Dropado*) exibam todos os animes salvos pelo usuário em qualquer temporada, evitando que obras de temporadas anteriores ficassem ocultas.

---

## 15/12/2026

### Noite
* **Alinhamento Visual com o Design do Figma (Tema Esmeralda):**
  - Integração das referências visuais do protótipo no Figma para alinhar cores, espaçamentos, badges e tipografia do PWA com a identidade do aplicativo mobile.
  - Atualização da paleta escura (`#0c0e13`) com destaques em **Verde Esmeralda (`#4ADE80` / `#22C55E`)** em `src/app/globals.css`, `src/app/layout.tsx` e `src/app/page.tsx`.
  - Refatoração visual de `Navbar.tsx`, `SeasonalFeed.tsx`, `AnimeCard.tsx` e `src/app/login/page.tsx` para espelhar o layout do aplicativo.

---

## 17/12/2026

### Noite
* **Modal Promocional do Aplicativo Android (`AppPromoModal`):**
  - Criação do componente `src/components/AppPromoModal.tsx` e integração na página inicial (`src/app/page.tsx`) utilizando a arte `public/splash-screen.jpeg` do aplicativo mobile, copy da landing page (`CiAnime`) e link direto para download na **Google Play Store** (`com.newtongaliza.cinefilodeanime`).
  - Controle de exibição por sessão via `sessionStorage` (`cianime_promo_modal_dismissed`), com suporte a fechamento por tecla `Escape` ou clique no backdrop.
* **Documentação de Desenvolvimento (`DEVLOG.md`):**
  - Criação do arquivo `DEVLOG.md` estruturado por data e turno para registrar a evolução do projeto PWA no mesmo padrão do aplicativo Android.

---

## Ideias Futuras
* **Módulos Complementares do App:** Implementar no PWA as telas de **Perfil**, **Agenda Semanal**, **Mangá**, **Dubladores/Personagens**, **Estúdios** e **Sincronização MAL** já listadas no menu lateral da `Navbar`.
* **Tela de Detalhes da Obra:** Adicionar página dedicada de detalhes do anime com sinopse, contagem manual de episódios, links de streaming e integração com a ponte Anime ➔ Mangá.
