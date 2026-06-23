import Link from "next/link";
import {
  GitPullRequestIcon,
  MessageSquareIcon,
  ArrowRightIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-6 py-24">
      <main className="flex w-full max-w-2xl flex-col gap-10">
        <div className="flex flex-col gap-3 text-center sm:text-left">
          <h1 className="text-4xl font-semibold tracking-tight">
            Slack Watcher
          </h1>
          <p className="text-lg text-muted-foreground">
            Slack activity &amp; GitHub pull-request dashboard.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Link
            href="/pull-requests"
            className="group flex flex-col gap-2 rounded-xl border border-border bg-card p-5 ring-foreground/10 transition-colors hover:bg-muted/50"
          >
            <GitPullRequestIcon className="size-6 text-primary" />
            <div className="text-base font-medium">Pull Requests</div>
            <p className="text-sm text-muted-foreground">
              Open PRs labeled &quot;petal&quot; across lfkeycloak, ts-polaris
              and lua.
            </p>
            <span className="mt-1 inline-flex items-center gap-1 text-sm font-medium text-primary">
              Open
              <ArrowRightIcon className="size-3.5 transition-transform group-hover:translate-x-0.5" />
            </span>
          </Link>

          <div className="flex flex-col gap-2 rounded-xl border border-dashed border-border bg-muted/30 p-5">
            <MessageSquareIcon className="size-6 text-muted-foreground" />
            <div className="text-base font-medium text-muted-foreground">
              Slack Activities
            </div>
            <p className="text-sm text-muted-foreground">
              Mentions, threads and DMs from the Slack activity feed. Coming
              soon.
            </p>
            <Button variant="ghost" size="sm" className="mt-1 w-fit opacity-50" disabled>
              Not available
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}
