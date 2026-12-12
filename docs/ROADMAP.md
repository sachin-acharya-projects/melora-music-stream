# Melora Cleanup Roadmap

Catalog/data-model roadmap (canonical artists, recordings, releases and the
tooling around them). Code-quality work is tracked separately in
[IMPROVEMENTS.md](IMPROVEMENTS.md). Written 2026-11-30 on the `refactor`
branch; ported to `main` 2026-12-12 with completed items ticked (PR noted).

This roadmap is the working checklist for the refactor branch. It records the canonical metadata direction and broader cleanup work. Items are marked complete only when the implementation exists; audit items remain open until reviewed.

## 1. Canonical artist identity and classification
- [x] Canonical artist identity foundation and provider mappings (MusicBrainz, YouTube channel, YouTube Music, Last.fm, Spotify).
- [x] Identity confidence/status/source fields and conservative MusicBrainz resolution.
- [x] Preserve legacy external ID compatibility.
- [ ] Review classification workflow for artist, group, orchestra, choir, character, creator/channel, label, other, unknown.
- [ ] Avoid classifying a music artist solely from channel title.
- [x] Keep plain/podcast YouTube channels out of the catalog: imports require a YouTube Music artist page or an exact-name YouTube Music artist; existing ones pruned via `app.scripts.prune_non_artist_channels` (#81).
- [x] Unicode-aware name matching: non-Latin artist names no longer all normalize to "" and match each other (#84).
- [ ] Review ambiguous classification and identity cases; no automatic artist merges.

## 2. Canonical recordings
- [x] Canonical recording model and provider identity mappings.
- [x] Link playable songs to canonical recordings.
- [x] Create provisional recordings for sources when needed.
- [x] MusicBrainz recording enrichment with strict matching.
- [x] Reuse canonical recording for confidently verified playable sources.
- [x] Durable recording enrichment queue, retries, stale recovery, starvation fixes.
- [x] Shared MusicBrainz request rate limit, retry and cache.
- [ ] Run the duplicate-candidate report against the database and review its findings.
- [x] Add a Makefile target for generating the JSON report.
- [x] Implement a read-only report generator for existing canonical recording duplicate candidates.
- [x] Detect shared identity conflicts using identity mappings and MusicBrainz release-track references (review-only).
- [ ] Detect shared ISRCs across provider/type variants and validate ISRC normalization.
- [x] Detect candidate pairs using normalized title, artist-credit and duration (review-only heuristic).
- [x] Include provisional and orphan canonical recordings in the report (needs runtime review).
- [x] Generate a read-only, reviewable JSON report (no automatic merging).
- [ ] Design safe merge operations, including preservation of playable sources, release tracks, identities, favorites/history and all references.
- [ ] Require explicit review/confirmation for any merge.

## 3. Canonical releases and track reconciliation
- [x] Canonical release and identity foundation.
- [x] Canonical release tracks and artist credits.
- [x] MusicBrainz release resolution and tracklist enrichment.
- [x] Durable release enrichment jobs and retry/recovery.
- [x] Persist/reconcile MusicBrainz recording links.
- [ ] Audit reconciliation behavior and duplicate track creation.
- [ ] Audit multi-disc/position handling and track ordering.
- [ ] Audit editions, deluxe/remastered releases, compilations, singles and incomplete metadata.
- [ ] Review source-song selection/replacement and orphan links.
- [ ] Verify release tracks, recordings and source-song links remain consistent.

## 4. Playable sources and canonical recording separation
- [x] Playable Song records remain source-specific.
- [x] Multiple verified sources can reuse a canonical recording.
- [ ] Audit source-selection and fallback behavior.
- [ ] Audit source availability/dead links.
- [ ] Ensure source metadata cannot blindly overwrite verified canonical metadata.
- [ ] Ensure source removal does not unnecessarily remove canonical entities.

## 5. Discovery independent of playback/catalog registration
- [ ] Audit artist, release and song discovery.
- [ ] Separate provider discovery results from catalog registration where appropriate.
- [ ] Establish when discovered entities are persisted and canonicalized.
- [ ] Avoid creating catalog entities from browse-only activity.
- [ ] Preserve playback behavior and avoid artist registration based solely on playback/queue sync.

## 6. Artist metadata and credits
- [ ] Audit enrichment and metadata ownership.
- [ ] Audit artist credits for recordings/releases, including multiple artists and featured artists.
- [ ] Audit aliases, collaborations and name changes.
- [ ] Avoid replacing verified metadata with weak provider matches.
- [ ] Audit artist-to-recording and artist-to-release relationships.

## 7. Provider calls, cache and background jobs
- [x] Shared MusicBrainz rate limiting/retry/cache foundations.
- [x] Durable recording/release enrichment queues.
- [ ] Audit all provider requests and redundant calls.
- [ ] Audit caching coverage/TTL and provider rate limits.
- [ ] Audit fallback/error handling and provider ownership.
- [ ] Audit queue concurrency, duplicate jobs, failures, stale recovery and transaction boundaries.
- [ ] Ensure enrichment cannot block playback or unduly slow API requests.
- [ ] Add operational visibility/diagnostics where justified.

## 8. Database and migration integrity
- [x] Canonical artist/recording/release identity foundations.
- [x] Release-track infrastructure and prior migration fixes.
- [ ] Audit orphaned artists, recordings, releases, release tracks and identities.
- [ ] Audit songs without canonical recordings and canonicals without sources.
- [ ] Audit conflicting/dangling identities and foreign-key integrity.
- [x] Verify migration consistency and reproducibility from a clean database: CI `migrations` job runs upgrade → `alembic check` → downgrade/upgrade on Postgres 17; model/migration drift reconciled (#75).
- [ ] Verify upgrades on existing installations; use safe repair procedures.

## 9. Backend/API ownership and performance
- [ ] Audit API route/service responsibilities and provider coupling.
- [ ] Audit serialization and response shape consistency.
- [x] Fix known recursive album-favorite serialization issue.
- [ ] Audit N+1 queries, unnecessary database work and transaction boundaries.
- [ ] Refactor large services only when audit identifies cohesive boundaries.
- [ ] Audit error handling and API ownership.

## 10. Frontend cleanup and frontend/backend ownership
- [x] Prior layout/navbar spacing and sizing cleanup.
- [x] Playlist detail/navigation and follow-count alignment fixes.
- [ ] Audit spacing, typography, responsive behavior, loading/empty/error states and component duplication.
- [ ] Audit redundant frontend/backend requests and state/caching.
- [ ] Reduce frontend dependence on provider-specific metadata where canonical data is available.

## 11. Admin/catalog review tooling
- [x] Existing admin artist/song/user catalog surfaces.
- [ ] Review artist identity/classification tooling.
- [x] Duplicate candidate reporting: read-only `make recording-duplicate-report` (ported from the `refactor` branch, with the identity cross-check fixed).
- [ ] Duplicate candidate review workflow.
- [ ] Release reconciliation and integrity diagnostics.
- [ ] Safe catalog repair/merge tools (after review design).

## 12. CI, Docker and deployment reliability
- [x] Health-check alignment/startup grace and deployment diagnostic fixes.
- [x] Registry credential workflow corrections and isolation.
- [x] CI gates on every PR: lint, format, typecheck, tests, build, Docker image smoke test, migrations (#74, #75, #78); actions on Node 24 (#85).
- [x] Deploy fixes: data-volume ownership (#76), worker model registration (#78), health-check logging (#79), hardened deploy hook (#83), production URL secrets (#82).
- [ ] Continue CI/deployment reliability audit.
- [ ] Audit Docker build/production compose, environment handling and dependency versions.
- [ ] Audit failure recovery and diagnostics.

## Working sequence
1. Canonical recording duplicate-candidate audit/report.
2. Release reconciliation/integrity audit.
3. Artist classification and credit audit.
4. Provider/API/cache/background job audit.
5. Discovery/catalog-registration separation.
6. Database integrity audit and safe repair design.
7. Backend/API responsibility and performance audit.
8. Frontend/backend ownership and UI consistency audit.
9. Admin review tooling.
10. CI/deployment reliability follow-up.

**Safety rule:** candidate detection/reporting is read-only. No canonical merge or destructive catalog repair without an explicit reviewed operation.
