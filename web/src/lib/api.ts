import type {
  PullRequest,
  PullRequestsPullResponse,
} from "./types";

const API_BASE = "/api";

async function parseError(res: Response): Promise<string> {
  try {
    const data = await res.json();
    return data?.message ?? res.statusText;
  } catch {
    return res.statusText;
  }
}

export async function listPullRequests(): Promise<PullRequest[]> {
  const res = await fetch(`${API_BASE}/pull-requests`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error(await parseError(res));
  return res.json();
}

export async function pullPullRequests(): Promise<PullRequestsPullResponse> {
  const res = await fetch(`${API_BASE}/pull-requests/pull`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error(await parseError(res));
  return res.json();
}
