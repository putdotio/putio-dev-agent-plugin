---
name: putio-frontend-dev
description: "put.io end-user apps and shared frontend packages: UI, Paper design files, DESIGN.md, harnesses, docs, and delivery. Use in a put.io frontend repo or for put.io frontend conventions. SDKs, machine setup, putio CLI consumer use, browser-only inspection, and non-put.io frontends belong elsewhere."
---

# put.io frontend development

Target repo `AGENTS.md`, docs, and code precedent win over this skill.

## Start

1. Read `git ls-files '*AGENTS.md'`, `README.md`, and docs for the touched area; name the stack, verify command, delivery target, and proof surface.
2. Open the matching reference or Notion page when needed:
   - UI / Paper / `DESIGN.md`: [design](./references/design.md)
   - CI / verify / release / secrets: [delivery](./references/delivery.md)
   - Top-level & agent docs: [docs](./references/docs.md)
   - App / browser / TV / device proof: [test harness](./references/test-harness.md)
   - `start_from` / played state: [played state](./references/played-state.md)
   - `putio` CLI harness: [CLI harness](./references/cli-harness.md)
   - Machine setup: mise with `gh`, `jq`, `age`, and `fnox`; [repos.json](./repos.json) clones at their paths; font families `GT America` and `Berkeley Mono Variable` installed; put.io Paper, Notion, Sentry, Slack, Intercom, PostHog, and Mobbin MCPs
   - Notion (read via Notion MCP; edit only when asked, Frontend pages only): [Frontend hub](https://app.notion.com/p/dd26f70efbfb4eb0ba4dce43e3e12d01), [Secrets management](https://app.notion.com/p/3ded546ba2f581e19b74c6d119adb228), [Engineering defaults](https://app.notion.com/p/3fdd546ba2f58118ae24c5b5de65cb26)

## Repositories

[repos.json](./repos.json) maps repos, paths, owning teams, and visibility.

- Cross-repo tasks iterate `owns` containing `frontend` (include SDKs only when asked) and run each repo's `verify`.
- Shared-repo frontend scope: `putdotio/.github` (`frontend-*` workflows, shared `actions/*`, Renovate presets) and this plugin (`putio-frontend-dev`, `putio-frontend-setup`, `putio-frontend-triage`, `putio-sdk-dev`).
- Check `visibility` before cross-referencing: private content stays in private repos.

## Rules

- **Boundaries & design:** Parse external input at boundaries without unsafe casts; model bug-sensitive flows as exhaustive states; surface typed, localized expected errors while containing unexpected failures; keep effects in adapters and leaf components.
- **Credentials:** Only official put.io websites take username, password, or current OTP; TOTP seeds stay in the secret provider. CLI, mobile, TV, extension, and harness clients use OAuth or device-link (codes/tokens only).
- **Media URLs:** Authorize with the account download token (query param or `Authorization: Token`), never the API access token (File URL token contract in Notion).
- **Analytics:** Add new events/values to the Notion analytics contract in the same task; never link or quote it in public repos.
- **Ownership & review:** Never move backend-owned logic (such as playability) into a client. Treat a review finding as a defect only when it breaks the spec; quote the contract line before changing code.
- **Delivery:** Merging/pushing to `main` is delivery (including triggered deploys). Ask first for manual deploy/publish, secret/provider changes, writes outside the forge, or force-pushes.
- **PR bodies:** Outcome, real risks, unverified gaps, and one visual aid (screenshot, recording, Mermaid, table, or code sample). Omit test counts, command logs, and review history.
- **Fixtures:** Name seeded content from the [demo library](./references/test-harness.md#demo-library), so any capture can ship in a store listing.
- **Conventions:** Record non-obvious ones in the nearest `AGENTS.md`.

## Proof

- Run the owner's checks for changed behavior and dependents (full gate when required, shared inputs changed, or coverage uncertain). Report package, consumer, browser, and device proof separately.
- On Vitest `>=5.1` repos, iterate with `vp test run --since-last-run` (or `vitest run --since-last-run`) and finish with the full suite; `--since-last-run` tracks imported modules only, not `fs` reads, templates, or spawned binaries.
- Prove user-visible changes on the real browser, app, simulator, emulator, or device (first load, loading, error, empty, small screens, focus, races) and inspect the rendered result yourself.
- Mocked runs and fixture screenshots are regression tests — never proof and never PR visuals.
- Reuse passing proof while source, inputs, and environment are unchanged. Name blocked proof and why; stop runtimes you started.
