# slack-watcher

A NestJS REST API to manage Slack messages and threads, backed by the local
[`slackcli`](https://github.com/shaharia-lab/slackcli) binary.

## Setup

```bash
npm install
cp .env.example .env   # adjust SLACKCLI_BIN / PORT if needed
```

`slackcli` must already be authenticated (`slackcli auth list`).

## Run

```bash
npm run start:dev     # watch mode
npm run start:prod    # from built dist/
```

## Configuration (`.env`)

| Var               | Description                                  | Default                                  |
| ----------------- | -------------------------------------------- | ---------------------------------------- |
| `SLACKCLI_BIN`    | Absolute path to the slackcli binary         | `/Users/mark/playgroud/slackcli/dist/slackcli` |
| `SLACK_WORKSPACE` | Optional workspace id/name (`--workspace`)   | slackcli default workspace               |
| `PORT`            | HTTP port                                    | `3000`                                   |

## Endpoints

### `GET /activities`

Pulls the Slack **Activity feed** (mentions, threads, DMs, reactions, invites)
via `slackcli activity feed --json` — this is the same data as Slack's Activity
tab.

Query params:

| Param    | Description                                              | Default                    |
| -------- | ------------------------------------------------------- | -------------------------- |
| `mode`   | `chrono_reads_and_unreads` (all) or `priority_unreads_v1` | `chrono_reads_and_unreads` |
| `types`  | Comma-separated entry types to include                  | all types                  |
| `limit`  | Number of items                                         | `50`                       |
| `cursor` | Pagination cursor (use `nextCursor` from prev response) | —                          |

```json
{
  "total": 3,
  "unread": 3,
  "nextCursor": "YWN0aXZpdHk6...",
  "activities": [
    {
      "key": "at_user-C0AELP442U8-1781558092.367949-1781546028.086959",
      "type": "at_user",
      "isUnread": true,
      "feedTs": "1781558092.367949",
      "channelId": "C0AELP442U8",
      "threadTs": "1781546028.086959",
      "messageTs": "1781558092.367949",
      "authorUserId": "U08V9HESLAE"
    }
  ]
}
```

`type` is one of the Slack activity entry types: `at_user`, `at_channel`,
`at_everyone`, `at_user_group`, `keyword`, `thread_v2`, `dm`, `message_reaction`,
`*_invite`, `list_*`, `generic_system_alert`, etc.

### `GET /activities/views`

Lists the Activity tabs/views (All, DMs, Mentions, Threads, custom) with their
`entry_types` filters, via `slackcli activity views --json`.

> **Note:** the Activity feed uses Slack's internal `activity.feed` /
> `activity.views` endpoints, which require **browser-token** auth (xoxc/xoxd)
> in slackcli. Standard bot/user tokens are not supported by these endpoints.

## Architecture

```
Client ──HTTP──▶ NestJS (ActivitiesController)
                   └▶ ActivitiesService
                        └▶ SlackCliService ──exec──▶ slackcli ──▶ Slack
```

`SlackCliService` is a generic wrapper (`runJson` / `runRaw`) so adding more
features (threads, search, send, saved items) is just a new module that calls it.

## Frontend (`web/`)

A Next.js 16 + shadcn/ui dashboard. It proxies `/api/*` to the NestJS backend
via `rewrites()` in `web/next.config.ts` (`BACKEND_URL`, default
`http://localhost:3000`).

```bash
cd web
pnpm install
cp .env.example .env.local   # set BACKEND_URL if the API isn't on :3000
pnpm dev                     # http://localhost:3001 (or next free port)
```

Run the API and the frontend in two terminals. Pages:

- `/` — landing
- `/pull-requests` — open PRs labeled "petal" with size buckets (light/heavy/
  super heavy), repo & size filters, and a "Pull from GitHub" button.
