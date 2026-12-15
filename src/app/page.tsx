"use client";

import { useState } from "react";
import { Navbar } from "@/components/Navbar";
import { SeasonalFeed } from "@/components/SeasonalFeed";

export default function Home() {
  const [searchQuery, setSearchQuery] = useState("");

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar onSearch={setSearchQuery} searchQuery={searchQuery} />
      <main className="flex-1">
        <SeasonalFeed searchQuery={searchQuery} />
      </main>
    </div>
  );
}
