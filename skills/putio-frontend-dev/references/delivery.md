# Delivery

Workflow detail lives in the put.io Notion:

- [Delivery model](https://app.notion.com/p/3ded546ba2f58103ae8ce55b0f7a7f9d):
  targets, trusted refs, release identities
- [Release security](https://app.notion.com/p/3ded546ba2f581a39ec9e28f38e6d3fc):
  rulesets, runners, CI cost, incident runbook
- [Release workflow mechanics](https://app.notion.com/p/3fdd546ba2f58124966ce3993500204e):
  workflow YAML
- [Repo secrets setup](https://app.notion.com/p/3fdd546ba2f5813d8a36fd219d145900):
  per-repo environment and local secret layout
- [Secrets management](https://app.notion.com/p/3ded546ba2f581e19b74c6d119adb228):
  vault layout and test accounts

Each repo's workflows and release config own its targets, triggers, and gates.

## Verify

1. Build, verify, deploy, and smoke logic lives in repo commands. CI calls one
   repo-local `verify` from thin workflow YAML; keep an existing multi-lane
   task graph's lanes.
2. End `verify` with the shared `actions/links` and `actions/scan` steps from
   [putdotio/.github](https://github.com/putdotio/.github), pinned to a full
   commit SHA with a version comment; its README owns the calling contract.
3. Get `verify` passing locally before touching publish or deploy automation.

## Release

- pnpm's `minimumReleaseAge` gate exempts trusted publishers by name under
  `minimumReleaseAgeExclude`: `@putdotio/*` and official vendor packages such
  as `@effect/tsgo`. Never pin a version there.
- npm packages release through the shared `frontend-release-npm` workflow
  with OIDC.
- Secret-bearing jobs run on trusted refs, install fresh without caches, and
  pin actions to full SHAs with an exact version comment.
- Release writes use a `putio-ci` App token in the `release` Environment;
  package releases set `deployment: false`.
- Jobs that run project code never use `pull_request_target`.
- After a delivery change, run the artifact or app smoke check, or record the
  missing one as a repo gap.

## Secrets

- Default `verify` runs without secrets; secret-dependent flows get their own
  target (`live-test`, `deploy`, `release`).
- Keep public repos free of SOPS setup scripts and internal vault wiring;
  inject maintainer secrets from the frontend vault through
  `sops exec-env --same-process <payload> '<command>'`. Only write a gitignored
  `0600` `.env.local` when a tool or runtime cannot read process environment
  variables, and remove it before removing a worktree. `.gitignore` keeps
  `!.env.example` tracked.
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
