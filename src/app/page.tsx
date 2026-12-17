import { AppPromoModal } from "@/components/AppPromoModal";
import { Navbar } from "@/components/Navbar";
import { SeasonalFeed } from "@/components/SeasonalFeed";

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <SeasonalFeed />
      </main>
      <AppPromoModal />
    </div>
  );
}
