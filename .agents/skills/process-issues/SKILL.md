---
name: process-issues
description: >-
  Use this skill when the user asks to check, inspect, triage, review, or
  process GitHub issues or portal error/missing-article reports for
  OpenModelRail (e.g. "Schau nach den Issues", "Bearbeite die Issues",
  "Neue Meldungen prüfen", "Process open GitHub issues").
---

# Process OpenModelRail GitHub Issues

Triage open issues from `Pleff/openmodelrail`, verify factual data changes, ask
the user for approval, then apply, validate, push, and close/follow up cleanly.

## Workflow

### 1. Fetch open issues

Run the helper script (needs `gh` CLI access outside the sandbox on Windows):

```powershell
node .agents/skills/process-issues/scripts/fetch-issues.mjs
```

Pass `--issue <number>` to inspect a single issue. The script outputs JSON with
parsed `omrailReport` (`v0.2` payloads from the portal worker), `formFields`
(GitHub issue forms), and `category` (`"data"`, `"schema"`, or `"other"`).

If no open issues exist, report that briefly and stop.

### 2. Triage & verify (read-only)

1. **Classify scope:**
   - **Data issues** (`category: "data"` — `data-correction`, `missing-article`,
     `via-portal`, `domain:*`): prepare concrete data updates.
   - **Schema / code issues** (`category: "schema"` or portal/tool bug reports):
     **analyze and propose only** — do not edit schemas, portal, or tooling
     code without explicit user instruction.
2. **Inspect target record:** Use [data-mapping.md](./references/data-mapping.md)
   to map the report's `domain` / `subtype` / flat field keys to the exact
   `data/` JSON file and schema path. Check the current entry before proposing
   a diff.
3. **Check CC0 & facts:** Reject retail prices, copied catalog prose, or
   copyrighted marketing copy. Keep entries strictly factual.
4. **Verify source & determine `certainty`:**
   Use only the enum values from `spec/v0.1/common.schema.json`:
   `CONFIRMED`, `MEASURED`, `CONFLICTING`, `ASSUMED`.
   - Verified manufacturer / official datasheet or manual (check via web search
     when no source URL was supplied) → `CONFIRMED` (set `productUrl` /
     `manualUrl` or shared `sources` entry).
   - Physical measurement reported by contributor → `MEASURED` (add `sources`
     entry with `type: "COMMUNITY_MEASURED"` referencing the issue URL).
   - Plausible community report without official proof → `ASSUMED` (or keep
     higher existing `certainty` when only adding supplemental fields like
     `functions`) + `sources` entry with `type: "COMMUNITY_REPORT"` referencing
     the issue URL.
   - Contradictory, implausible, or missing required geometry → propose a
     follow-up comment with label `needs-info` (for missing tracks without
     geometry, you may also propose a backlog entry in
     `data/tracks/missing-tracks.omrail.json`).

### 3. Present triage table & wait for approval

Before editing any file, committing, pushing, commenting, or closing an issue,
show the user a concise table:

| # | Typ / Domain | Entität | Einschätzung / Certainty | Geplante Aktion |
| --- | --- | --- | --- | --- |

List the exact planned field diffs (or backlog entry / follow-up question /
schema analysis) and ask the user to confirm which issues to apply, query back,
or close (e.g. test issues or duplicates).

### 4. Apply approved data edits

- Follow the slim provenance model documented in
  [data-mapping.md](./references/data-mapping.md): shared `sources` + `src`,
  `certainty`, and direct `productUrl` / `manualUrl`.
- For vehicle `functions`, sort ascending by `key` (`0..68`) and reuse canonical
  role names from `tools/data-quality/function-roles.json` when applicable.
- If a resolved issue matches an entry in
  `data/tracks/missing-tracks.omrail.json`, remove or update it there too.
- Do **not** touch unrelated modified files in the working tree.

### 5. Validate & build

Run validation and build (all must pass with 0 errors):

```powershell
npm.cmd --prefix tools/validate run validate
npm.cmd --prefix tools/build-site run build
npm.cmd --prefix tools/build-site test
```

### 6. Commit, push & update GitHub issues

1. Check `git status -s` first and stage **only** the explicit data files
   edited for the approved issues (never `git add -A`).
2. On Windows PowerShell 5.1, run `git add`, `git commit`, and `git push` as
   three separate plain commands (outside sandbox if required for `.git` lock
   / network):
   - `git add <explicit data files>`
   - `git commit -m "data(<domain>): <summary> (fixes #<nr>)"`
   - `git push origin main`
3. Update the processed issues via `gh`:
   - **Resolved:**
     `gh issue close <nr> --repo Pleff/openmodelrail --comment "<kurze Zusammenfassung + Commit-SHA>"`
   - **Test / duplicate / wontfix (approved):**
     `gh issue close <nr> --repo Pleff/openmodelrail --comment "<kurzer Grund>"`
   - **Needs info:** ensure label exists (`gh label create needs-info --repo Pleff/openmodelrail --color d876e3 --description "More details or source needed" --force`), then:
     `gh issue edit <nr> --repo Pleff/openmodelrail --add-label needs-info`
     `gh issue comment <nr> --repo Pleff/openmodelrail --body "<freundliche Rückfrage>"`
