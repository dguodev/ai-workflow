---
name: slack-watcher-api
description: Query the slack-watcher REST API for Slack activity feed, Slack thread messages, and GitHub pull requests tagged "petal" across lotusflare repos. Use when the user asks to check Slack mentions/threads/DMs, list open petal PRs, inspect PR size/reviews, or says "slack-watcher", "activity feed", "petal PRs", "pull requests lotusflare".
---

# slack-watcher API

A local NestJS REST API at `http://localhost:3000` (configurable via `PORT`).
Swagger UI: `http://localhost:3000/api`. All endpoints are GET, return JSON,
and require no auth from the agent (the backend shells out to authenticated
`slackcli` and `gh` binaries).

## Base URL

```
BASE=http://localhost:3000
```

Override by checking `backend/.env` for `PORT`. If requests fail with
ECONNREFUSED, the backend is not running — tell the user to start it
(`cd backend && npm run start:dev`).

## Endpoints (quick reference)

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/activities` | Slack activity feed (mentions, threads, DMs, reactions) |
| GET | `/activities/views` | List Activity tabs (All, DMs, Mentions, Threads) |
| GET | `/threads/:channelId/:threadTs` | Pull + persist a Slack thread by channel + parent ts |
| GET | `/threads/:threadId/messages` | List persisted messages for an internal thread id |
| GET | `/pull-requests` | List all persisted PRs (oldest opened first) |
| GET | `/pull-requests/:repo` | List persisted PRs for one `owner/name` repo |
| GET | `/pull-requests/pull` | Fetch open PRs labeled "petal" from GitHub, upsert, return them |

## Common workflows

### "What are the latest Slack mentions / unread activity?"
```bash
curl -s "$BASE/activities?limit=20" | jq '.activities[] | {type, isUnread, channelName, authorUserName, text}'
```
Paginate with `?cursor=<nextCursor>`. Filter by type with `?types=at_user,thread_v2`.
The `text` field is enriched from the DB; `authorUserName` is resolved from the
slack_users cache. `channelName` is resolved from the `slack_channels` cache.

### "Show me open petal PRs"
```bash
curl -s "$BASE/pull-requests" | jq '.[] | {repo, number, title, sizeLabel, openedAt, lastReviewAt}'
```
If empty or stale, refresh from GitHub first:
```bash
curl -s "$BASE/pull-requests/pull" | jq '{total, perRepo, pullRequests: [.pullRequests[] | {repo, number, title, sizeLabel}]}'
```

### "Pull a specific Slack thread"
Needs a Slack channel id (e.g. `C0AELP442U8`) and the parent message ts
(e.g. `1781546028.086959`). Both come from an activity's `channelId` + `threadTs`.
```bash
curl -s "$BASE/threads/C0AELP442U8/1781546028.086959" | jq '.messages[] | {userName, text, ts}'
```

## Field notes

- **PR size buckets** (`sizeLabel`): `light` ≤100 lines, `heavy` 101–500,
  `super heavy` >500 (lines = `additions + deletions`).
- **PR dates**: `openedAt` = GitHub `createdAt`, `lastReviewAt` = max
  `reviews[].submittedAt`, `githubUpdatedAt` = PR's own `updatedAt`.
- **Thread messages**: `userName` is resolved from the `slack_users` cache
  (populated when threads are pulled). May be null if the user was never seen.
- **Activities**: `authorUserId` is the raw Slack user id; `authorUserName`
  is the resolved display name.

## Detailed response shapes

See [ENDPOINTS.md](ENDPOINTS.md) for full JSON response examples captured
from the live API.

## Troubleshooting

- **500 from `/pull-requests/pull`**: `gh` CLI not authenticated. Fix:
  `gh auth login` (needs `repo` scope).
- **500 from `/activities`**: `slackcli` not authenticated. Fix:
  `slackcli auth list` / re-auth. Activity feed requires browser-token
  (xoxc/xoxd) auth, not bot tokens.
- **Empty `/pull-requests`**: DB has no rows yet. Hit `/pull-requests/pull`
  first to populate.
