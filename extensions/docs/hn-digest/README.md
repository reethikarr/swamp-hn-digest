# @reethikarr/hn-digest

Top Hacker News stories whose titles match your keywords, from the public HN API. Read-only, no sign-in. Method: digest.

## Methods

- `digest`: scans the top stories and keeps titles that match `keywords`, up to `limit`.

## Example

```bash
swamp behavior run hn-digest digest --input 'keywords:json=["rust","linux"]' --input limit=5
```

## Limits

- Public data only. No secrets, no sign-in.
