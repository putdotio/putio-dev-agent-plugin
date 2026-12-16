# Test harness

Layers, platform notes, and examples live in Notion:
[Test harness guide](https://app.notion.com/p/3fdd546ba2f581b5b682c1f78d73848b).

- Extend the repo's existing harness commands and auth entrypoints before
  adding new ones.
- Expose repo-local, deterministic, typed commands with structured output.
  Platform verbs (`install`, `launch`, `screenshot`) stay apart from scenario
  verbs (`play-video`); product journeys and fixtures live in the app repo.
- Wire the harness into the repo's `verify`, `smoke`, or `live-test`
  entrypoint. Missing hardware or config fails early and names the exact setup
  it needs.
- Write screenshots, logs, state dumps, or recordings to an ignored working
  directory.
- Wait on observable state.
- A Sentry proof turns diagnostics on for the test profile, if needed, and
  restores the previous setting after.
- A file created with `files.copy` shares its MP4 conversion with the source. A
  test that needs a file without an MP4 uploads a fresh one.
- Checked-in files carry no device IPs, passwords, certificates, signing
  material, tokens, account identifiers, personal paths, or private content IDs.

## Demo library

Seeded files, folders, and people reach screenshots and store listings, so
they carry plain names any listing can show.

- Titles: invented ones, so no capture needs an attribution: Low Tide,
  Northbound, Paper Satellites, Quiet Hours, The Glass Orchard, with a year
  for films, such as `Northbound (2019).mkv`.
- Episodes: `Low Tide – Episode 1.mkv`. Subtitles take the video's name plus
  `.en.srt`.
- Music: `Static Bloom – Main Theme.flac`.
- Long names: `Paper Satellites – The Complete Director's Commentary Edition.mkv`.
- People: fictional first names.
- Release-style input (resolution, codec, release group, `SxxEyy`) lives inside
  the parser test that needs it, with `PUTIO` as the group.

## Auth

- Use a repository-configured test profile, never a developer's cookies,
  personal account, or ambient CLI auth. Public examples say `<test-profile>`.
- If the profile is missing, use the [provisioning procedure](https://app.notion.com/p/3ded546ba2f581e19b74c6d119adb228)
  to import a pre-authorized test token. Recheck the selected profile before
  any write. Stop if the approved credentials are missing or invalid.
- Browser automation on the official login page may take the current one-time
  code from the secret provider for that process only.
- Harnesses never exchange credentials, generate TOTP, or call a
  credential-login API; standard OAuth refresh is fine.
- Keep credentials and tokens out of logs, state dumps, transcripts,
  artifacts, command arguments, and uploads.
- Harness payloads hold only non-account test fixtures. Unattended runs use
  dedicated machine identities.
- Through the `putio` CLI, follow the [CLI harness](./cli-harness.md) contract.
- Before driving a sign-in page, look for the app's debug switch that takes an
  access token, such as a `PUTIO_E2E_*` launch variable. Launch with the test
  profile's OAuth token in the process environment (`SIMCTL_CHILD_<NAME>` for
  `simctl launch`), never as an argument.

## Device-code budget

put.io gives device-code requests a small per-IP budget. Every lane, harness,
and device on one network shares it, and requests made while limited still
count and extend the ban.

- Signed-out and sign-in proofs run on a seeded API. Only a dedicated live
  sign-in journey requests real codes.
- Live proofs start signed in. Reuse a session: keep the install, or cache the
  app's token per host outside the repo, owner-only. Never request a code per
  run or per fresh device.
- Never sign out a reused session in teardown; that revokes it for every run.
- Run code-spending steps one at a time across parallel lanes.
- Never retry or poll a 429. Stop and report `X-RateLimit-Reset`. A
  `captcha-needed` ban needs a person on the same network.
