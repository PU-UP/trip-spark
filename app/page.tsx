import { HomePageContent } from "@/components/home/home-page-content";
import { getDb } from "@/lib/db";
import { destinations, rowToDestination } from "@/lib/db/schema";

export default function HomePage() {
  const db = getDb();
  const allDestinations = db.select().from(destinations).all().map(rowToDestination);

  return <HomePageContent destinations={allDestinations} />;
}
