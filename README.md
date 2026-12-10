<div align="center">
  <p>
    <img src="https://static.put.io/images/putio-boncuk.png" width="72" alt="put.io logo">
  </p>

  <h1>putdotio/putio-dev-agent-plugin</h1>

  <p>Standalone skills for put.io development.</p>
</div>

## Catalog

| Skill                                                            | Use it for                                                                      |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| [`putio-frontend-dev`](skills/putio-frontend-dev/SKILL.md)       | End-user apps, shared frontend packages, test harnesses, and frontend delivery. |
| [`putio-sdk-dev`](skills/putio-sdk-dev/SKILL.md)                 | Typed API clients and SDK packages.                                             |
| [`putio-frontend-triage`](skills/putio-frontend-triage/SKILL.md) | Routing frontend bug reports, Sentry alerts, and QA findings.                   |
| [`putio-frontend-setup`](skills/putio-frontend-setup/SKILL.md)   | Run by hand: check or fix a frontend machine's tools, clones, fonts, and MCPs.  |

## Install

Browse the catalog:

```bash
pnpm dlx skills add putdotio/putio-dev-agent-plugin --list
```

Install one skill globally:

```bash
pnpm dlx skills add putdotio/putio-dev-agent-plugin -g -s putio-frontend-dev
```

Replace `putio-frontend-dev` with another catalog name. Omit `-g` for a
repository-local installation.

The repository is also the `putio` marketplace with one plugin, `putio-dev`,
that bundles all skills:

```bash
claude plugin marketplace add putdotio/putio-dev-agent-plugin
claude plugin install putio-dev@putio
```

The marketplace serves `main`.

Codex takes the same marketplace with `codex plugin marketplace add` and
`codex plugin add`. Cursor and Grok Build read `.cursor-plugin/plugin.json`.
The root `plugin.json` follows
[Agent Plugins](https://agent-plugins.org) for other clients that install
plugins from Git.

## Docs

- [Contributing](CONTRIBUTING.md): setup, skill layout rules, and the verify gate

## Security

Report security or privacy issues through the [put.io security policy](https://github.com/putdotio/.github/blob/main/SECURITY.md).

## License

Licensed under the [MIT License](LICENSE).
