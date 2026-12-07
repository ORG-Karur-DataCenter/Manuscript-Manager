/**
 * Runs the card-by-card inbox search FOR the main tracker, from this one.
 *
 * VENDORED, REVIEWED COPY. This is a frozen copy of the main tracker's
 * scripts/search-for-linked.mjs (DHIBIN-VIKASH/Manuscript-Manager @ c9ac560),
 * kept in THIS repository so that Dr Sathish's Gmail token — which lives only
 * in this repository's Actions secrets — is only ever handed to code that has
 * been read and frozen here, never to code fetched and executed from another
 * repository at run time. See scripts/linked-search/PROVENANCE.md.
 *
 * The ONE change from the upstream file: the main tracker's cards and config
 * are read from a directory passed as the first argument (a read-only,
 * data-only checkout of the main tracker), instead of from this script's own
 * repository. The library imports below resolve to the vendored copies in
 * ./lib, so no code from the checked-out repository is ever run.
 *
 *   node scripts/linked-search/search-for-linked.mjs <main-tracker-dir> <out.json>
 *
 * It reads the main tracker's cards (<main-tracker-dir>/data/manuscripts.json),
 * searches his inbox for every active one (./lib/inbox-search.mjs), and writes
 * what it found to <out.json>, which this tracker commits and publishes. The
 * main tracker reads it back and files it.
 *
 * <out.json> keeps the ids already read (so nothing is classified twice) and
 * each card's finds for 120 days, so a run the main tracker misses loses
 * nothing.
 */
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { searchInbox, collectSearchResults } from "./lib/inbox-search.mjs";
import { ourAddresses } from "./lib/ourselves.mjs";

const SRC = process.argv[2];
const OUT = process.argv[3];
if (!SRC || !OUT) {
  console.error("Usage: node scripts/linked-search/search-for-linked.mjs <main-tracker-dir> <out.json>");
  process.exit(1);
}
const ROOT = path.resolve(SRC);
const load = async (f, fallback) => { try { return JSON.parse(await readFile(f, "utf8")); } catch { return fallback; } };

const db = await load(path.join(ROOT, "data", "manuscripts.json"), null);
const { trackers = [] } = await load(path.join(ROOT, "config", "linked-trackers.json"), {});
const { accounts = [] } = await load(path.join(ROOT, "config", "accounts.json"), {});
const policy = await load(path.join(ROOT, "config", "deadlines.json"), { defaultDays: 7, journalDays: {} });
const account = trackers.find((t) => t.email === (process.env.SEARCH_INBOX || "drsathishmuthu@gmail.com"));
if (!db || !account) { console.error("No tracker data, or no such inbox in config/linked-trackers.json."); process.exit(1); }

const prev = await load(OUT, { cards: {}, seenIds: [] });
const known = new Set(db.manuscripts.flatMap((m) => (m.timeline || []).map((t) => t.source?.messageId)).filter(Boolean));
const state = { seenIds: prev.seenIds || [] };
const ours = ourAddresses([...accounts, ...trackers], ["dhibinvikash@outlook.com"]);

const { ran, report } = await searchInbox(db, { account, state, ours, policy, label: account.label });
if (!ran) process.exit(1);

const out = collectSearchResults(db, { known, prev, account, seenIds: state.seenIds });
await writeFile(OUT, JSON.stringify(out, null, 2) + "\n");
const found = report.filter((r) => r.added.length);
console.log(`Wrote ${OUT}: ${found.length} card(s) with news.`);
for (const r of found) console.log(`  ${r.title.slice(0, 70)}\n    + ${r.added.join("\n    + ")}`);
