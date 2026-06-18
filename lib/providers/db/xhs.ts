import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { destinations } from "@/lib/db/schema";
import { getPlayGuideByDestinationId } from "./xhs-play-guide";
import type { XhsGuide, XhsProvider } from "../types";

export class DbXhsProvider implements XhsProvider {
  async getGuides(destinationId: number): Promise<XhsGuide[]> {
    const db = getDb();
    const row = db.select().from(destinations).where(eq(destinations.id, destinationId)).get();
    if (!row) return [];
    try {
      return JSON.parse(row.xhsLinks) as XhsGuide[];
    } catch {
      return [];
    }
  }

  async getPlayGuide(destinationId: number) {
    return getPlayGuideByDestinationId(destinationId);
  }
}

export const dbXhsProvider = new DbXhsProvider();
