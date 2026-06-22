"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { DestinationCard } from "@/components/destinations/destination-card";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { rowToDestination } from "@/lib/db/schema";

type Destination = ReturnType<typeof rowToDestination>;

async function fetchDestinations(): Promise<Destination[]> {
  const res = await fetch("/api/destinations");
  if (!res.ok) throw new Error("Failed to load destinations");
  return res.json() as Promise<Destination[]>;
}

export default function DestinationsPage() {
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let cancelled = false;

    fetchDestinations()
      .then((data) => {
        if (!cancelled) setDestinations(data);
      })
      .catch(() => {
        if (!cancelled) setDestinations([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  async function confirmDelete() {
    if (!deleteId) return;
    setDeleting(true);
    setLoading(true);
    try {
      await fetch(`/api/destinations/${deleteId}`, { method: "DELETE" });
      setDeleteId(null);
      setDestinations(await fetchDestinations());
    } finally {
      setDeleting(false);
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">目的地管理</h1>
          <p className="text-muted-foreground">管理上海周边周末自驾候选目的地</p>
        </div>
        <Button asChild>
          <Link href="/destinations/new">
            <Plus className="h-4 w-4" />
            新增目的地
          </Link>
        </Button>
      </div>

      {loading ? (
        <p className="text-muted-foreground">加载中...</p>
      ) : destinations.length === 0 ? (
        <div className="rounded-xl border border-dashed p-8 text-center">
          <p className="mb-4 text-muted-foreground">暂无目的地，点击上方按钮添加</p>
          <Button asChild>
            <Link href="/destinations/new">新增第一个目的地</Link>
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {destinations.map((dest) => (
            <DestinationCard key={dest.id} destination={dest} onDelete={setDeleteId} />
          ))}
        </div>
      )}

      <Dialog open={deleteId !== null} onOpenChange={(open) => !open && setDeleteId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>确认删除</DialogTitle>
            <DialogDescription>删除后无法恢复，确定要删除这个目的地吗？</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteId(null)}>
              取消
            </Button>
            <Button variant="destructive" onClick={confirmDelete} disabled={deleting}>
              {deleting ? "删除中..." : "确认删除"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
