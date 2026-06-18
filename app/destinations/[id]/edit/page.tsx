import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { DestinationForm } from "@/components/destinations/destination-form";
import { getDb } from "@/lib/db";
import { destinations, rowToDestination } from "@/lib/db/schema";

type Props = { params: Promise<{ id: string }> };

export default async function EditDestinationPage({ params }: Props) {
  const { id } = await params;
  const destId = Number(id);
  if (Number.isNaN(destId)) notFound();

  const db = getDb();
  const row = db.select().from(destinations).where(eq(destinations.id, destId)).get();
  if (!row) notFound();

  const dest = rowToDestination(row);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">编辑目的地</h1>
        <p className="text-muted-foreground">{dest.name}</p>
      </div>
      <DestinationForm initialData={dest} />
    </div>
  );
}
