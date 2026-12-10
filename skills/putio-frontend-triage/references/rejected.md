# Rejected approaches

Do not propose these again without new user-impact evidence.

- `putio-tv-legacy` S3 website loader: add no UI, error handling, or upload automation. A maintainer uploads it by hand; do not file upload-lag issues.
- Sentry noise from installed builds: use a Sentry fingerprint or grouping rule, not app code.
- Sentry stack traces: do not strip minified vendor frames on the client.
- Layout: do not fix widths under 320px or enlarged default fonts.
- `putio-web` `apps/tv` loader entrypoints stay unhashed by contract. Do not hash them.
- Link checks: offline only. No scheduled online link checkers.
- Lint: no "no comments" rules, grep or source-regex lint rules, or meta-tests.
- Tests: no cross-repo copy or fixture consistency tests.
- CI: no WebKit browser matrix for auth.
