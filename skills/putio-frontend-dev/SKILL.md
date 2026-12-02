---
name: putio-frontend-dev
description: "put.io end-user apps and shared frontend packages: build or review UI, design canvases, DESIGN.md, tests, test harnesses, docs, delivery, and machine setup. Use in a put.io frontend repository or for put.io frontend conventions. SDK and API client work, putio CLI consumer operations (CLI use inside a test harness stays here), browser-only put.io inspection, and non-put.io frontends belong elsewhere."
---

# put.io frontend development

The target repo's `AGENTS.md`, docs, and code precedent win over this skill.

## Start

1. Read the repo's `AGENTS.md` files (`git ls-files '*AGENTS.md'`), `README.md`,
   and the docs for the area you change.
2. Name the stack, the verify entrypoint, the delivery target, and where you
   will run the change to prove it.
3. Open the reference or [Notion page](#knowledge-base) the task needs:
   - Design canvases, `DESIGN.md`, UI built to a design:
     [design](./references/design.md)
   - CI, verify, release, secrets: [delivery](./references/delivery.md)
   - README, CONTRIBUTING, templates, agent docs: [docs](./references/docs.md)
   - Browser, native, TV, emulator, or device proof:
     [test harness](./references/test-harness.md)
   - Playback that saves `start_from` or marks files played:
     [played state](./references/played-state.md)
   - Harness setup through the `putio` CLI:
     [CLI harness](./references/cli-harness.md)
   - Machine tools and repo clones:
     [environment setup](./references/environment-setup.md)

## Knowledge base

The put.io Notion [Frontend hub](https://app.notion.com/p/dd26f70efbfb4eb0ba4dce43e3e12d01),
read through the Notion MCP, owns product, spec, design, and delivery detail.
Read the matching page before deciding:

| Topic                                           | Page                                                                              |
| ----------------------------------------------- | --------------------------------------------------------------------------------- |
| Where secrets live, test accounts               | [Secrets management](https://app.notion.com/p/3ded546ba2f581e19b74c6d119adb228)   |
| Schemas, state machines, errors, forms, styling | [Engineering defaults](https://app.notion.com/p/3fdd546ba2f58118ae24c5b5de65cb26) |

Edit a Notion page only when the task asks for that edit, and only a Frontend page unless the task names another.

## Repositories

[repos.json](./repos.json) lists put.io repositories with their canonical
checkout path, owning teams, and visibility.

- Frontend repos list `frontend` in `owns`. A cross-repo task iterates those,
  includes SDKs only when the task does, and runs each repo's own verify.
- In shared repos, frontend work lives in `putdotio/.github`'s `frontend-*`
  workflows and this plugin's `putio-*` skills.
- Check `visibility` before quoting across repos: private content stays in
  private repos.

## Rules

- **Types**: parse external input at the boundary and derive types from the
  validated contract. Fix type errors at the boundary; avoid casts and non-null
  assertions.
- **State**: model bug-sensitive flows as explicit states with exhaustive
  handling.
- **Errors**: show expected errors as typed, localized messages. Contain
  unexpected failures so unrelated UI keeps rendering.
- **Effects**: keep them in adapters and leaf components so render trees stay
  pure.
- **Credentials**: only an official put.io website takes a username, password,
  or current one-time code, and the TOTP seed stays in the authorized secret
  provider. CLI, mobile, TV, extension, and harness clients sign in through
  OAuth or device-link and handle only codes and tokens.
- **Media URLs**: authorize with the account download token, as a query
  parameter or an `Authorization: Token` header. Never use the API access
  token. The File URL token contract in the put.io Notion owns this.
- **Analytics**: a new event or value goes into the analytics contract in the
  put.io Notion in the same task. Public repos never link or quote it.
- **Delivery**: merging or pushing to `main` is delivery, including the
  deploys it starts. Ask first for a manual deploy or publish, secret or
  provider changes, writes outside the forge, and force-pushes.
- **PR bodies**: the outcome, real risks, what stayed unverified, and one
  visual aid (screenshot, recording, Mermaid, table, or code sample). Leave out
  test counts, command logs, and review history.
- **Conventions**: record non-obvious ones in the nearest `AGENTS.md`.

## Proof

- Run the owner's checks for the changed behavior and its dependents. Run the
  full gate when the owner requires it, shared inputs changed, or coverage is
  uncertain. Report package, consumer, browser, and device proof separately.
- Exercise user-visible changes in the real browser, app, simulator, emulator,
  or device: first load, loading, error, empty, small screens, focus, and races.
  Look at the rendered result yourself.
- Mocked runs and fixture screenshots are regression tests. They are never
  proof and never PR visuals.
- A review finding is a defect only when it breaks the spec the work
  implements. Quote the contract line before changing code. Never move
  knowledge the backend owns, such as playability, into a client.
- Reuse passing proof while its source, inputs, and environment are unchanged.
- Name each proof you could not run and what blocked it. Finding a command
  does not authorize live actions.
- Stop the runtimes you started.
