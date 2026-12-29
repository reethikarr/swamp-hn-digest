# @reethikarr/hn-digest

Top Hacker News stories whose titles match your keywords, from the public
[HN API](https://github.com/HackerNews/API). Read-only, no sign-in.

## What it does

- Fetches the current top 100 story ids from `/topstories.json`.
- Fetches each item, then keeps titles that contain any keyword (case-insensitive substring match).
- Stops at `limit` matches, in HN rank order.
- Writes the result to the `digest` resource (instance name `top`).

## Setup

None. No vault, no token, no configuration. The API is public.

## Methods

### `digest`

Scan HN top stories and keep titles matching any keyword.

| Argument   | Type     | Required | Default | Notes                                   |
|------------|----------|----------|---------|-----------------------------------------|
| `keywords` | string[] | yes      | none    | At least one. Blank entries are ignored. |
| `limit`    | integer  | no       | 10      | Positive. Max matches to keep.           |

Example:

```bash
swamp behavior run hn-digest digest --input 'keywords:json=["rust","linux"]' --input limit=5
```

## Output

The `digest` resource (`top`) has this shape:

| Field       | Type     | Meaning                                  |
|-------------|----------|------------------------------------------|
| `keywords`  | string[] | Keywords you passed in                   |
| `scanned`   | number   | Items fetched (up to 100)                |
| `stories`   | object[] | Matches: `id`, `title`, `url`, `score`, `by` |
| `checkedAt` | string   | ISO 8601 timestamp of the run            |

Shape of the data (values are placeholders):

```json
{
  "keywords": ["rust"],
  "scanned": 100,
  "stories": [
    { "id": 0, "title": "<title>", "url": "<url>", "score": 0, "by": "<user>" }
  ],
  "checkedAt": "<ISO timestamp>"
}
```

Read it back with `swamp data get hn-digest digest --json`.

## Limits

- Scans only the top 100 stories, not all of HN.
- Matches titles only, not story text or comments.
- Items without a url get the HN item link; missing score becomes 0 and missing author becomes an empty string.
- Deleted or missing items are skipped.
- Resource is kept 7 days; the last 10 versions are retained.
- Public data only. No secrets, no sign-in.

## Troubleshooting

- `HN API ... failed: <status>`: the HN API returned a non-2xx status. Retry later.
- Empty `stories`: no top-100 title matched. Try broader keywords or check `scanned`.
- Validation error on `keywords`: pass at least one keyword as JSON, for example `'keywords:json=["rust"]'`.
- Network error: the host needs outbound HTTPS to `hacker-news.firebaseio.com`.
