# AGENTS.md

Contributor guidance for this public put.io skill catalog.

- Keep top-level docs short. Skills are quick references: the rules an agent
  needs to act, plus links. Detail, templates, and examples live in the put.io
  Notion Frontend hub; add to `skills/<name>/references/` only when it changes
  agent decisions.
- Skill frontmatter has `name` and `description`, plus
  `disable-model-invocation: true` for user-invoked skills. Descriptions must
  name the put.io target, the requests that activate the skill, and the
  nearest work that does not belong to it. A user-invoked skill sets
  `policy.allow_implicit_invocation: false` in `agents/openai.yaml`.
- Put routing and shared constraints in `SKILL.md` and conditional procedures
  in focused references.
- Keep each skill package standalone. Do not require or sequence against a
  sibling package. State prerequisites and boundaries as capabilities.
- Keep public skills free of private repository content, credentials, account
  details, support cases, and machine-local paths. The frontend repository
  registry may carry repository names, repo slugs, canonical paths, owners,
  visibility, topics, and mode.
- Keep current commands and volatile implementation details with the repository
  that owns them. Link public upstream sources when a stable pointer is useful.
- Write skill scripts in TypeScript that Node runs directly, using Node
  built-ins only. `pnpm run verify` typechecks and tests them.
- Keep `agents/openai.yaml` picker metadata aligned with `SKILL.md`.
- Keep eval scenarios under `skills/<name>/evals/<scenario>/` as `task.md`
  plus `criteria.json`. Update an eval only when its scenario or acceptance
  criteria changed.
- Setup, validation, and PR notes: [CONTRIBUTING.md](CONTRIBUTING.md).
