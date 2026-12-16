---
name: putio-frontend-setup
description: "put.io frontend machine setup: check or converge tools, repo clones, brand fonts, MCP connections, and vault access on a workstation or a sandbox such as Capy. Use when setting up or auditing a machine for put.io frontend or Paper design work. App code, SDK-only machines, and secret provisioning belong elsewhere."
---

# put.io frontend setup

Use these profiles for a full macOS or Linux environment. For one repository,
follow its contributor guide and pinned tool versions.

## Profiles

The user names the profile. Ask when the request does not name one.

- `workstation`: a person's machine with supervised agents. Software plus vault
  access (age identity, `fnox check`).
- `sandbox`: an unattended agent machine, such as a Capy VM run from Slack or
  automations. Software only; the GitHub auth and vault rows show `n/a`.

Profiles select software. Access is provisioned by a human, never by this
skill. On a `sandbox`, never request, install, or print secrets.

Each profile is a catalog in [`catalog/`](./catalog): tools, fonts, MCPs, and
human steps. Items outside the chosen profile show `n/a`.

## Verbs

- `check` (default) is read-only.
- `converge` installs missing software (tools, fonts, clones) and is
  idempotent: a second run changes nothing. On `workstation`, run it only when
  the user asked. On `sandbox`, run it before any Paper work: sandbox machines
  start without the brand fonts, and Paper falls back to other fonts silently.

```bash
node scripts/setup.ts <workstation|sandbox> [check|converge]
```

Run it from this skill's directory with Node 24 or later. Without Node, use
`mise x node@24 -- node scripts/setup.ts …`.

It prints one table of `item`, `status`, and `fix`. Statuses: `ok`, `missing`
(converge fixes it), `unprovisioned` (a human grants access), `manual`, and
`n/a`. It exits non-zero while any row is `missing` or `unprovisioned`.

## Steps

1. Run the script with the named profile and verb.
2. Resolve every `manual` row that starts with `agent:`. Find the put.io
   connection in this harness's MCP list or its gateway (such as executor),
   then make the read-only call the row names.
3. Report the final table with each `agent:` row set to `ok` or `missing`. Hand
   the `human:` and `unprovisioned` rows to the user.

Done when every row is `ok` or `n/a`, or each remaining row names its fix and
owner.

## What it checks

- **Tools:** `mise`, then the profile's tools through `mise use -g`. On
  `workstation`, `gh` is signed in as an active `putdotio` organization member,
  and that account also uploads PR media. On `sandbox`, git and `gh` go through
  the platform's GitHub proxy, so the machine holds no GitHub token.
- **Repos:** every entry of the frontend registry (`repos.json` from
  `putdotio/putstack` on `main`; set `PUTIO_REPOS_JSON` to use a
  local file). On `workstation`, each is cloned at its canonical path and
  private entries are reachable. On `sandbox`, the platform clones the repos
  (Capy: its project config), so the check uses `git ls-remote` for private repos.
- **Fonts:** GT America Standard (thin to black, with italics) and Berkeley Mono
  variable from `static.put.io`. `converge` verifies each download against its
  pinned sha256 and OpenType header, then installs to `~/Library/Fonts` or
  `~/.local/share/fonts/putio`. It installs one Berkeley Mono file, the TTF, and
  requires the exact families `GT America` and `Berkeley Mono Variable`: Paper
  font tokens name one family, and Chromium finds the variable file only by that
  name. Files that the `putio-ios` and `putio-android`
  brand-font manifests also pin carry the same sha256.
- **MCPs:** Both profiles run [read-only probes](./catalog/mcps.json) on confirmed
  put.io connections. Mark unavailable connections `missing`. Paper renders
  only Google Fonts and installed fonts.
- **Vault (`workstation`):** `oathtool` is available for provider-issued codes,
  an age identity exists at `~/.config/fnox/age.txt`
  (or `FNOX_AGE_KEY_FILE`), and `fnox -P <profile> --no-defaults check --all --strict` resolves
  the [verification profiles](./scripts/setup.ts) without printing values.

Font binaries are licensed: they stay on the machine, outside every repository.

## Clones and worktrees

Agent worktrees live in the coding harness's worktree folder, outside the
canonical checkouts. Run `mise trust` in every new clone or worktree that has a
mise config before running its commands.
