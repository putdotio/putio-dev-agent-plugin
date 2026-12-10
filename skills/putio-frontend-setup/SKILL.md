---
name: putio-frontend-setup
description: "Check or fix a put.io frontend machine: tools, repository clones, brand fonts, and MCP connections. SDK-only and backend machines belong elsewhere."
disable-model-invocation: true
---

# put.io frontend setup

Brings a macOS or Linux machine to the put.io frontend layout. Repos pin Node,
pnpm, and platform toolchains in their own mise config or version files.

## Modes

- `check` (default) is read-only.
- `fix` installs what is missing and is idempotent: a second run changes
  nothing.

Run the script from this skill's directory:

```bash
scripts/setup.sh check
scripts/setup.sh fix
```

It prints one table of `item`, `status` (`ok`, `missing`, `manual`), and `fix`,
and exits non-zero while any row is `missing`. Run `fix` only when the user
asked for it.

## Steps

1. Run the script in the requested mode.
2. Resolve every `manual` row that starts with `agent:`:
   - List this harness's own MCP connections, including gateways such as
     executor. Paper, Notion, Sentry, and Slack each need a put.io connection.
   - Call Paper `list_resources`; the result's `teamName` is `put.io`.
3. Report the final table with each `agent:` row set to `ok` or `missing`. Hand
   the `human:` rows to the user.

Done when every row is `ok`, or each remaining row names its fix and owner.

## What it checks

- **Tools:** `mise`, then `gh`, `jq`, `age`, `sops`, and the `putio` CLI through
  `mise use -g`. `gh` is signed in to an active `putdotio` organization member;
  that account also uploads PR media. `age` and `sops` decrypt the local
  secrets vault.
- **Repos:** every entry of the frontend registry (`repos.json` from
  `putdotio/putio-dev-agent-plugin` on `main`; set `PUTIO_REPOS_JSON` to use a
  local file) is cloned at its canonical path, and private entries are
  reachable. Private entries clone only for organization members.
- **Fonts:** GT America Standard (thin to black, with italics) and Berkeley Mono
  variable from `static.put.io`. `fix` verifies each download against its pinned
  sha256 and OpenType header, then installs to `~/Library/Fonts` or
  `~/.local/share/fonts/putio`. It installs one Berkeley Mono file, the TTF, so
  only one family registers. Files that the `putio-ios` and `putio-android`
  brand-font manifests also pin carry the same sha256.
- **MCPs:** the Paper remote MCP (`https://mcp.paper.design`) answers, and
  Claude Code's `claude mcp list` shows Paper, Notion, Sentry, and Slack as
  connected. Other harnesses get `agent:` rows.
- **Human only:** the put.io Paper team invite, and the browser's local-font
  permission for Paper. Paper renders only Google Fonts and installed fonts.

Font binaries are licensed: they stay on the machine, outside every repository.

## Clones and worktrees

Agent worktrees live in the coding harness's worktree folder, outside the
canonical checkouts. Run `mise trust` in every new clone or worktree that has a
mise config before running its commands.
