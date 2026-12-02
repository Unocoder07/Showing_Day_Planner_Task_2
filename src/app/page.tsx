import { Planner } from "@/components/planner";
import { CITIES } from "@/lib/cities";
import { listShowingViews } from "@/lib/showings";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export default async function Home() {
  const saved = await listShowingViews();

  return (
    <Planner
      cities={CITIES.map((city) => ({ slug: city.slug, name: city.name }))}
      initialShowings={saved.showings}
      showingsError={saved.error}
      storageReady={saved.storageReady}
    />
  );
}
