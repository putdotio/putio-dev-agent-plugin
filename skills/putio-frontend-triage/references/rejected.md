# Rejected approaches

Do not propose these again without new user-impact evidence.

- `putio-tv-legacy` S3 website loader: reject upload-lag reports and requests for UI or upload automation.
- Sentry noise from installed builds: use a Sentry fingerprint or grouping rule, not app code.
- Sentry stack traces: do not strip minified vendor frames on the client.
- Layout: do not fix widths under 320px or enlarged default fonts.
- `putio-web` `apps/tv` loader entrypoints stay unhashed by contract. Do not hash them.
- Link checks: offline only. No scheduled online link checkers.
- Lint: no "no comments" rules, grep or source-regex lint rules, or meta-tests.
- Tests: no cross-repo copy or fixture consistency tests.
- CI: no WebKit browser matrix for auth.
