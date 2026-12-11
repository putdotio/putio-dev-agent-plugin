---
name: putio-sdk-dev
description: "put.io SDK and API client packages in TypeScript, Swift, Kotlin, and similar languages: build, review, or release them. Use in a put.io SDK repository or for put.io SDK conventions. End-user app code, putio CLI operations, browser-only put.io inspection, and non-put.io SDKs belong elsewhere."
---

# put.io SDK development

Target repo `AGENTS.md`, docs, and release policy win. Detail lives in Notion: [SDK engineering guide](https://app.notion.com/p/3fdd546ba2f5817a9a06fc5f5f99db7b) and [Frontend hub](https://app.notion.com/p/dd26f70efbfb4eb0ba4dce43e3e12d01) › Products. For releases/publishes, read [release](./references/release.md).

## Rules

- **Shape & scope:** Public, domain-first, native packages — Effect-first TypeScript (canonical full client), `async throws` Swift, coroutine-first Kotlin. Swift and Kotlin stay narrower and widen only for verified backend behavior first-party apps use.
- **Boundary:** Parse at the boundary; parsed types and typed errors are public API. Keep parallel public clients (e.g., Promise and Effect) aligned.
- **Sources of truth (in order):** backend behavior/tests → current first-party app usage → maintained SDKs → archived clients → published docs.
- **Endpoint changes:** Verify backend/app usage first; update request model, response parser, error mapping, public export, deterministic tests, and README/API docs together; add a non-destructive live test when local tests cannot prove behavior.

## Verification & delivery

- Run canonical `verify` (plus dependents/installed-package/consumer proof when relevant; full gate when required or shared inputs change). Claim full verification only after running all affected unit, fixture, and live layers.
- On TypeScript SDKs using Vitest `>=5.1`, iterate on unit tests with `vp test run --since-last-run`, keep live suites on explicit target commands, and finish with `verify`.
- Live-test credentials come from `putdotio/internal` ([Secrets management](https://app.notion.com/p/3ded546ba2f581e19b74c6d119adb228)) via `fnox -c ~/projects/putdotio/putio-internal/fnox.toml -P sdk --no-defaults exec -- <cmd>`. Keep secret-manager scripts and `.env.local` out of SDK repos.
- Merging to `main` is delivery (including CI releases). Ask first for manual publish/release, coverage-threshold changes, or irreversible live writes.
