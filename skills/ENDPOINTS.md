# Endpoint reference

Captured from the live API at `http://localhost:3000`. Field names are exact;
null fields omitted where obvious. Date strings are ISO 8601.

## GET /activities

Query params (all optional): `mode` (`chrono_reads_and_unreads` default, or
`priority_unreads_v1`), `types` (comma-separated entry types), `limit`
(default 50), `cursor` (pagination).

```json
{
  "total": 2,
  "unread": 1,
  "nextCursor": "YWN0aXZpdHk6ZXlKc1lYTjBYM0p2ZH...",
  "activities": [
    {
      "key": "at_user_group-C024DFCMN0Z-1781965596.393829",
      "type": "at_user_group",
      "isUnread": true,
      "feedTs": "1781965596.393829",
      "channelId": "C024DFCMN0Z",
      "channelName": "deployment",
      "threadTs": null,
      "messageTs": "1781965596.393829",
      "authorUserId": "U055AU6H210",
      "authorUserName": "prathmesh",
      "text": "<https://github.com/lotusflare/observability-gitops/pull/1252> <!subteam^S04892AB6BY> thanks",
      "reaction": null,
      "unreadCount": null
    }
  ]
}
```

`type` values: `at_user`, `at_channel`, `at_everyone`, `at_user_group`,
`keyword`, `thread_v2`, `dm`, `message_reaction`, `*_invite`, `list_*`,
`generic_system_alert`, etc.

## GET /activities/views

No params.

```json
{
  "total": 5,
  "views": [
    {
      "id": "Av0ARRNMKBNW",
      "name": "All",
      "emoji": null,
      "view_type": "all",
      "position": "1000000000",
      "sort": "newest",
      "density": "compact",
      "filters": null
    }
  ]
}
```

## GET /threads/:channelId/:threadTs

Path params: `channelId` (Slack channel id like `C0AELP442U8`), `threadTs`
(parent message timestamp like `1781546028.086959`). Pulls the thread from
Slack via slackcli, upserts parent + all replies, returns them.

```json
{
  "channelId": "C0AELP442U8",
  "threadTs": "1781546028.086959",
  "messageCount": 3,
  "messages": [
    {
      "id": 1,
      "threadId": 1,
      "channelId": "C0AELP442U8",
      "ts": "1781546028.086959",
      "threadTs": null,
      "userId": "U08V9HESLAE",
      "userName": "hassan-lotus",
      "text": "original message text",
      "type": "message",
      "replyCount": 2,
      "reactions": null,
      "files": null,
      "rawPayload": { },
      "createdAt": "2026-06-18T21:20:48.675Z",
      "updatedAt": "2026-06-18T21:20:48.675Z"
    }
  ]
}
```

## GET /threads/:threadId/messages

Path param: `threadId` (internal numeric id from the `threads` table — the
`threadId` field returned by the endpoint above). Returns persisted messages
oldest first, same shape as `messages[]` above.

## GET /pull-requests

No params. Returns all persisted PR rows, oldest `openedAt` first.

```json
[
  {
    "id": 15,
    "repo": "lotusflare/lfkeycloak",
    "number": 907,
    "title": "[AMPL-2484] Enforce valid-subjects for JWTBearerGrant flow and CIBA flow",
    "url": "https://github.com/lotusflare/lfkeycloak/pull/907",
    "authorLogin": "rajivbiswas-web",
    "authorName": null,
    "state": "OPEN",
    "labels": ["dont merge", "Petal"],
    "baseRefName": "main",
    "headRefName": "AMPL-2484",
    "additions": 2423,
    "deletions": 316,
    "changedFiles": 22,
    "sizeLabel": "super heavy",
    "openedAt": "2026-03-12T07:36:10.000Z",
    "lastReviewAt": "2026-05-11T17:21:09.000Z",
    "githubUpdatedAt": "2026-05-14T06:02:36.000Z",
    "rawPayload": { },
    "createdAt": "2026-06-18T21:20:48.675Z",
    "updatedAt": "2026-06-18T21:20:48.675Z"
  }
]
```

### Size classification
`sizeLabel` is derived from `additions + deletions`:
- `light` — ≤ 100 total lines
- `heavy` — 101–500 total lines
- `super heavy` — > 500 total lines

## GET /pull-requests/:repo

Path param: `repo` in `owner/name` form (e.g. `lotusflare/lfkeycloak`).
Returns the same row shape as above, filtered to one repo.

## GET /pull-requests/pull

No params. Fetches open PRs labeled with the configured label (default
`petal`) from the configured repos (default `lotusflare/lfkeycloak`,
`lotusflare/ts-polaris`, `lotusflare/lua`) via `gh pr list --json`, upserts
them, returns the full set sorted oldest-first.

```json
{
  "repos": [
    "lotusflare/lfkeycloak",
    "lotusflare/ts-polaris",
    "lotusflare/lua"
  ],
  "label": "petal",
  "total": 19,
  "perRepo": [
    { "repo": "lotusflare/lfkeycloak", "count": 15 },
    { "repo": "lotusflare/ts-polaris", "count": 4 },
    { "repo": "lotusflare/lua", "count": 0 }
  ],
  "pullRequests": [ ]
}
```

`pullRequests[]` has the same shape as `GET /pull-requests` rows above.

## Configuration (backend/.env)

| Var | Default | Purpose |
|-----|---------|---------|
| `PORT` | `3000` | HTTP port |
| `DATABASE_URL` | — | PostgreSQL connection string (required) |
| `SLACKCLI_BIN` | `/Users/mark/playgroud/slackcli/dist/slackcli` | slackcli binary path |
| `SLACK_WORKSPACE` | unset | Optional workspace id/name for slackcli |
| `GH_BIN` | `gh` | GitHub CLI binary path |
| `GITHUB_PR_REPOS` | `lotusflare/lfkeycloak,lotusflare/ts-polaris,lotusflare/lua` | Comma-separated repos for PR pull |
| `GITHUB_PR_LABEL` | `petal` | Label filter for PR pull |

## Database tables (for direct SQL if needed)

- `slack_users(id, name, real_name, email)` — cached Slack user profiles
- `threads(id, channel_id, thread_ts, parent_message_ts, reply_count, ...)`
- `messages(id, thread_id, channel_id, ts, user_id, text, raw_payload, ...)`
- `pull_requests(id, repo, number, title, size_label, opened_at, last_review_at, ...)`
- `slack_activities(id, key, type, is_unread, channel_id, author_user_id, ...)`
- `slack_channels(id, name, is_channel, is_private, ...)` — cached Slack channel/conversation names
