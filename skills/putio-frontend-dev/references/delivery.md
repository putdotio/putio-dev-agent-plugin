# Delivery

Workflow detail lives in the put.io Notion:

- [Delivery model](https://app.notion.com/p/3ded546ba2f58103ae8ce55b0f7a7f9d):
  targets, trusted refs, release identities, workflow YAML mechanics
- [Release security](https://app.notion.com/p/3ded546ba2f581a39ec9e28f38e6d3fc):
  rulesets, runners, CI cost, incident runbook
- [Secrets management](https://app.notion.com/p/3ded546ba2f581e19b74c6d119adb228):
  vault layout, repo secret setup, and test accounts

Each repo's workflows and release config own its targets, triggers, and gates.

## Verify

1. Build, verify, deploy, and smoke logic lives in repo commands. CI calls one
   repo-local `verify` from thin workflow YAML; keep an existing multi-lane
   task graph's lanes.
2. Follow the [shared workflow contract](https://github.com/putdotio/.github)
   for the final link and secret scans.
3. Get `verify` passing locally before touching publish or deploy automation.

## Release

- pnpm's `minimumReleaseAge` gate exempts trusted publishers by name under
  `minimumReleaseAgeExclude`: `@putdotio/*` and official vendor packages such
  as `@effect/tsgo`. Never pin a version there.
- Before release, check the trusted ref, identity and artifact handoff against
  Delivery model. Stop if PR code could reach secrets or a privileged trigger.
  Check the repository's live Environment restrictions before dispatch.
- After a delivery change, run the artifact or app smoke check, or record the
  missing one as a repo gap.

## Secrets

- Default `verify` runs without secrets; secret-dependent flows get their own
  target (`live-test`, `deploy`, `release`).
- Use Secrets management for profile selection and process injection.
  Agents never run `op`. Only create a gitignored `0600` `.env.local` when
  a tool cannot read the process environment. Remove it before cleanup.
- Exceptions keep their own setup: native Xcode builds, repos that
  hold signing material, and repos whose `.env.example` carries plain device or
  runtime values.
- CI reads Environment secrets or OIDC; it never decrypts the vault or calls
  `op`.
- Public docs name only the input variable, commands, and output path, never
  vault names, payload paths, recipients, or account identifiers. Non-secret
  OIDC federation IDs used as shared workflow/action defaults (such as
  `actions/beta-notes` in `putdotio/.github`) are exempt; this plugin also
  intentionally keeps its Notion hub links and `repos.json` inventory.
