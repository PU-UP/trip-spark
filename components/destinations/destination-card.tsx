import Link from "next/link";
import { Clock, Pencil, Trash2, MapPin } from "lucide-react";
import { DestinationCover } from "@/components/destinations/destination-cover";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import type { rowToDestination } from "@/lib/db/schema";

type Destination = ReturnType<typeof rowToDestination>;

type Props = {
  destination: Destination;
  onDelete?: (id: number) => void;
};

export function DestinationCard({ destination, onDelete }: Props) {
  return (
    <Card className="flex flex-col overflow-hidden pt-0">
      <DestinationCover
        name={destination.name}
        region={destination.region}
        coverImage={destination.coverImage}
        fetchCover={false}
      />
      <CardHeader>
        <div className="flex items-start justify-between gap-2">
          <div>
            <CardTitle>{destination.name}</CardTitle>
            <CardDescription className="mt-1 flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" />
              {destination.region}
            </CardDescription>
          </div>
          <Badge variant="secondary">{"¥".repeat(destination.budgetLevel)}</Badge>
        </div>
      </CardHeader>
      <CardContent className="flex-1 space-y-3">
        <p className="line-clamp-2 text-sm text-muted-foreground">{destination.description}</p>
        <div className="flex items-center gap-1 text-sm text-muted-foreground">
          <Clock className="h-3.5 w-3.5" />
          约 {destination.driveMinutes} 分钟 · {destination.distanceKm} km
        </div>
        <div className="flex flex-wrap gap-1">
          {destination.tags.map((tag) => (
            <Badge key={tag} variant="outline">
              {tag}
            </Badge>
          ))}
        </div>
      </CardContent>
      <CardFooter className="gap-2">
        <Button variant="outline" size="sm" asChild>
          <Link href={`/destinations/${destination.id}/edit`}>
            <Pencil className="h-3.5 w-3.5" />
            编辑
          </Link>
        </Button>
        {onDelete && (
          <Button variant="destructive" size="sm" onClick={() => onDelete(destination.id)}>
            <Trash2 className="h-3.5 w-3.5" />
            删除
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}
