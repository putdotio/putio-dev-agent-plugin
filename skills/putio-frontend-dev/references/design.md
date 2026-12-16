# Design

## Precedence

Three sources, highest first. When they disagree, the higher one wins and you
fix the lower one.

1. **[`@putdotio/design`](https://github.com/putdotio/putio-design)**: tokens,
   fonts, and icons that platforms share. A shared value it lacks is a
   putio-design change first; the platform takes it from the next release.
2. **The surface's design contract**: check the nearest agent guide. Native
   apps usually keep `DESIGN.md` at the repository root. The web monorepo
   uses the [web contract](https://github.com/putdotio/putio-design/blob/main/DESIGN.md)
   for the app, website and Auth, and [its TV contract](https://github.com/putdotio/putio-web/blob/main/apps/tv/DESIGN.md)
   for TV. Platform decisions and type scales belong in the applicable file.
3. **The platform's Paper file**: boards and reference captures. A choice in
   Paper becomes binding when it lands in `DESIGN.md`.

## Rules

- On web, follow Tailwind's names and scales (`--space-N` is `p-N`); the root
  font size stays 100%. TV and native platforms keep their own grids.
- Stories and Playwright specs test behavior, never computed styles or copy;
  styles and copy come from `@putdotio/design`.
- Porting a screen across platforms carries its actions, order, copy and
  tokens. Draw it with the target platform's stock components.

## Loop

1. **Capture** the shipped app through the repository's harness.
2. **Board** the change in the platform's Paper file, starting from those
   captures, with references beside it.
3. **Record** the chosen option in `DESIGN.md`, in the pull request that
   builds it or in a docs pull request before it.
4. **Build**, then compare proof captures against the board.

## `DESIGN.md`

- Use the
  [design.md format](https://github.com/google-labs-code/design.md/blob/main/docs/spec.md):
  YAML front-matter tokens, then `##` sections in the spec's order. Product
  rules beyond the spec go in extra sections after them.
- Shared tokens are generated from the locked `@putdotio/design` release and
  checked in the repository's gate. Platform-only tokens live in its front
  matter.
- The repository's verify gate lints `DESIGN.md` against the format.

## Paper

The put.io Notion
[Design canvases](https://app.notion.com/p/403d546ba2f581b89776c1760cf77bae)
page indexes every Paper file, its owner, and how the team works with it.
File links are private: they live in Notion.

- Paper edits need the Paper MCP and the brand fonts installed. Without them,
  name the board and the change for the user to make.
- Read a board right before you edit it. Others edit the file between your
  reads.
- Add a new space for a platform as a page in its existing file.
- Boards carry one-line titles and labels. Rules, parity lists and rationale
  go to Notion.
- Reference captures of ecosystem apps stay on the file's References page,
  labeled with the app's name.
