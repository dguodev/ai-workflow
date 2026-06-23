"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowLeftIcon,
  GitPullRequestIcon,
  RefreshCwIcon,
  ExternalLinkIcon,
} from "lucide-react";

import { listPullRequests, pullPullRequests } from "@/lib/api";
import type { PullRequest, SizeLabel } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const SIZE_VARIANT: Record<
  SizeLabel,
  { variant: "default" | "secondary" | "destructive"; label: string }
> = {
  light: { variant: "secondary", label: "light" },
  heavy: { variant: "default", label: "heavy" },
  "super heavy": { variant: "destructive", label: "super heavy" },
};

const SIZE_KEYS: SizeLabel[] = ["light", "heavy", "super heavy"];

function shortRepo(repo: string): string {
  return repo.split("/")[1] ?? repo;
}

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function relativeDays(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const days = Math.floor((Date.now() - d.getTime()) / 86_400_000);
  if (days <= 0) return "today";
  if (days === 1) return "1 day ago";
  return `${days} days ago`;
}

function PullRequestsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const repoFilter = searchParams.get("repo") ?? "all";
  const sizeFilter = searchParams.get("size") ?? "all";

  const [prs, setPrs] = useState<PullRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [pulling, setPulling] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    listPullRequests()
      .then((rows) => {
        if (active) setPrs(rows);
      })
      .catch((e) => {
        if (active) setError((e as Error).message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const setFilter = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (!value || value === "all") {
      params.delete(key);
    } else {
      params.set(key, value);
    }
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  };

  const handlePull = async () => {
    setPulling(true);
    const t = toast.loading("Pulling PRs from GitHub…");
    try {
      const res = await pullPullRequests();
      setPrs(res.pullRequests);
      toast.success(`Pulled ${res.total} PRs labeled "${res.label}"`, {
        description: res.perRepo
          .map((r) => `${shortRepo(r.repo)}: ${r.count}`)
          .join(" · "),
        id: t,
      });
    } catch (e) {
      toast.error("Failed to pull PRs", {
        description: (e as Error).message,
        id: t,
      });
    } finally {
      setPulling(false);
    }
  };

  const repos = useMemo(() => {
    const set = new Set(prs.map((p) => p.repo));
    return Array.from(set).sort();
  }, [prs]);

  const filtered = useMemo(() => {
    return prs
      .filter((p) => repoFilter === "all" || p.repo === repoFilter)
      .filter((p) => sizeFilter === "all" || p.sizeLabel === sizeFilter)
      .sort(
        (a, b) =>
          new Date(a.openedAt ?? 0).getTime() -
          new Date(b.openedAt ?? 0).getTime(),
      );
  }, [prs, repoFilter, sizeFilter]);

  const counts = useMemo(() => {
    const c: Record<string, number> = {
      light: 0,
      heavy: 0,
      "super heavy": 0,
    };
    for (const p of prs) if (p.sizeLabel) c[p.sizeLabel]++;
    return c;
  }, [prs]);

  const sizeActive = (key: string) => sizeFilter === key;
  const totalActive = sizeFilter === "all";

  return (
    <div className="flex flex-1 flex-col gap-6 px-6 py-8">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon-sm" nativeButton={false} render={<Link href="/" />}>
            <ArrowLeftIcon className="size-4" />
          </Button>
          <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
            <GitPullRequestIcon className="size-6" />
            Pull Requests
          </h1>
        </div>
        <Button onClick={handlePull} disabled={pulling}>
          <RefreshCwIcon
            className={pulling ? "size-4 animate-spin" : "size-4"}
          />
          {pulling ? "Pulling…" : "Pull from GitHub"}
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <Card
          size="sm"
          role="button"
          tabIndex={0}
          onClick={() => setFilter("size", "all")}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setFilter("size", "all");
            }
          }}
          className={`cursor-pointer transition-shadow hover:ring-2 hover:ring-primary/50 ${
            totalActive ? "ring-2 ring-primary" : ""
          }`}
        >
          <CardHeader>
            <CardDescription>Total</CardDescription>
            <CardTitle>{prs.length}</CardTitle>
          </CardHeader>
        </Card>
        {SIZE_KEYS.map((key) => {
          const active = sizeActive(key);
          return (
            <Card
              key={key}
              size="sm"
              role="button"
              tabIndex={0}
              onClick={() => setFilter("size", active ? "all" : key)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setFilter("size", active ? "all" : key);
                }
              }}
              className={`cursor-pointer transition-shadow hover:ring-2 hover:ring-primary/50 ${
                active ? "ring-2 ring-primary" : ""
              }`}
            >
              <CardHeader>
                <CardDescription className="capitalize">
                  {key}
                </CardDescription>
                <CardTitle
                  className={
                    key === "super heavy"
                      ? "text-destructive"
                      : key === "heavy"
                        ? ""
                        : "text-muted-foreground"
                  }
                >
                  {counts[key]}
                </CardTitle>
              </CardHeader>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Open PRs labeled &quot;petal&quot;</CardTitle>
          <CardDescription>
            {repos.map(shortRepo).join(", ")}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <select
              value={repoFilter}
              onChange={(e) => setFilter("repo", e.target.value)}
              className="h-8 rounded-lg border border-border bg-background px-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              <option value="all">All repos</option>
              {repos.map((r) => (
                <option key={r} value={r}>
                  {shortRepo(r)}
                </option>
              ))}
            </select>
            <select
              value={sizeFilter}
              onChange={(e) => setFilter("size", e.target.value)}
              className="h-8 rounded-lg border border-border bg-background px-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              <option value="all">All sizes</option>
              <option value="light">Light</option>
              <option value="heavy">Heavy</option>
              <option value="super heavy">Super heavy</option>
            </select>
            {(repoFilter !== "all" || sizeFilter !== "all") && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => router.push(pathname)}
              >
                Clear filters
              </Button>
            )}
            <span className="ml-auto text-sm text-muted-foreground">
              {filtered.length} shown
            </span>
          </div>

          {error ? (
            <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
              {error}
            </div>
          ) : loading ? (
            <div className="flex flex-col gap-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              No pull requests. Click &quot;Pull from GitHub&quot; to fetch.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-20">PR</TableHead>
                  <TableHead>Title</TableHead>
                  <TableHead className="w-32">Repo</TableHead>
                  <TableHead className="w-36">Author</TableHead>
                  <TableHead className="w-28">Size</TableHead>
                  <TableHead className="w-32">Lines</TableHead>
                  <TableHead className="w-36">Opened</TableHead>
                  <TableHead className="w-36">Last review</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((p) => {
                  const size = p.sizeLabel
                    ? SIZE_VARIANT[p.sizeLabel]
                    : null;
                  return (
                    <TableRow key={`${p.repo}-${p.number}`}>
                      <TableCell className="font-mono text-xs">
                        <a
                          href={p.url ?? "#"}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                        >
                          #{p.number}
                          <ExternalLinkIcon className="size-3" />
                        </a>
                      </TableCell>
                      <TableCell className="max-w-md truncate font-medium">
                        {p.title ?? "—"}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {shortRepo(p.repo)}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {p.authorName || p.authorLogin || "—"}
                      </TableCell>
                      <TableCell>
                        {size && (
                          <Badge variant={size.variant}>{size.label}</Badge>
                        )}
                      </TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        <span className="text-emerald-600">
                          +{p.additions ?? 0}
                        </span>{" "}
                        /{" "}
                        <span className="text-rose-600">
                          -{p.deletions ?? 0}
                        </span>
                        {p.changedFiles != null && (
                          <span className="ml-1">
                            ({p.changedFiles} file
                            {p.changedFiles === 1 ? "" : "s"})
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-sm">
                        <div>{formatDate(p.openedAt)}</div>
                        <div className="text-xs text-muted-foreground">
                          {relativeDays(p.openedAt)}
                        </div>
                      </TableCell>
                      <TableCell className="text-sm">
                        <div>{formatDate(p.lastReviewAt)}</div>
                        <div className="text-xs text-muted-foreground">
                          {relativeDays(p.lastReviewAt) || "no reviews"}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function PullRequestsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-1 items-center justify-center px-6 py-24">
          <Skeleton className="h-96 w-full max-w-4xl" />
        </div>
      }
    >
      <PullRequestsContent />
    </Suspense>
  );
}
