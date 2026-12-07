# Vendored linked-search code

This directory is a **frozen, reviewed copy** of the main tracker's inbox-search
code, used so that Dr Sathish's Gmail refresh token — held only in this
repository's Actions secrets — is only ever handed to code that was read and
pinned here, never to code fetched and executed from another repository at run
time.

## Source

- Repository: `DHIBIN-VIKASH/Manuscript-Manager`
- Branch: `claude/manuscript-tracking-app-jhj4p7`
- Commit: `c9ac560062c9633fe30ba87351677cb2da9c5da4`
- Files: `scripts/search-for-linked.mjs` and its import closure under
  `scripts/lib/` (`classify, deadline, gmail, inbox-search, linked, mailbox,
  ourselves, outlook, prefilter, providers, registry, schema, subject-rules,
  text`).

## Changes from upstream

The library files in `lib/` are copied **verbatim**. The entry script
`search-for-linked.mjs` has exactly one change: the main tracker's cards and
config are read from a directory given as the first CLI argument (a read-only,
data-only checkout of the main tracker) instead of from this script's own
repository. All `./lib/...` imports resolve to the copies in this directory, so
**no code from the checked-out main tracker is executed** — only its JSON data
and config are read.

## Why data-only checkout is safe

The workflow (`.github/workflows/search-for-main-tracker.yml`) checks out the
main tracker only for its data/config and never runs `npm install` or any
script from it. A tampered `manuscripts.json`/config in the main tracker could
at worst make this job search different cards or fail — it cannot exfiltrate
the token, because the vendored code's only outbound calls are to Gmail (to
read) and the configured classifier APIs (to label), and it never sends any
environment variable anywhere but as auth to those hosts.

## Refreshing this copy

If the upstream search logic changes, re-copy from the new upstream commit,
**re-read the diff**, update the commit hash above, and only then merge.
