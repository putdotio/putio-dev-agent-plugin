---
name: putio-frontend-triage
description: "Triage or route a put.io frontend bug report, Sentry alert, or QA finding to its repo, branch, and build. Use before you investigate or file a put.io app, TV, or web bug. Fixing the bug belongs to putio-frontend-dev; SDK contract bugs belong to putio-sdk-dev; backend bugs belong to the put.io backend."
---

# put.io frontend triage

Target repo `AGENTS.md` files and current tags win over this skill.

## Route a report

1. Get the app, platform, install source, version or build, and failure time.
2. Use the surface and release prefix below to shortlist repositories. Check each candidate with `git ls-remote --tags https://github.com/putdotio/<repo>.git '*<build>*'`. A failed lookup leaves the build unverified.
3. Pick the repo and branch line below. Confirm the bug on its live code path.
4. Read the repo's `AGENTS.md`, recent merged PRs, and closed issues.
5. Check [rejected approaches](./references/rejected.md) before you propose a fix.
6. Confirm the put.io Notion account, then follow “How frontend work is tracked” for verified reports. If access fails, stop without switching accounts.
7. Public issues and PRs carry no customer details and no links to private sources.

## Surface to repo

| Surface                                                              | Repo                                                                                                     |
| -------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `app.put.io`, `auth.put.io`, `put.io` marketing site, TV web rewrite | `putio-web`                                                                                              |
| `tv.put.io`, packaged Tizen and webOS legacy shells                  | `putio-tv-legacy`                                                                                        |
| Browser extension                                                    | `putio-webextension`                                                                                     |
| Roku                                                                 | `putio-roku`                                                                                             |
| `static.put.io`                                                      | `putio-static`                                                                                           |
| Raycast                                                              | `putio-raycast`                                                                                          |
| CLI, sync apps, and SDKs                                             | [Frontend registry](https://github.com/putdotio/putstack/blob/main/skills/putio-frontend-dev/repos.json) |

## Branch lines

- `putio-ios` `main`: SwiftUI rewrite for iOS, watchOS, and tvOS (TestFlight betas).
- `putio-ios` `legacy`: 3.x UIKit App Store app; tags `v3.*`. Its bundle ID is `com.putio.tvOS`.
- `putio-tv-native-legacy`: Apple TV 2.x; tags `apple-tv-v2.*`.
- An Apple TV build with no `apple-tv-v2.*` tag: inspect `putio-ios` `main` (`Apps/tvOS`) as a search hint. Corroborate the build or release before patching; a missing tag does not prove ownership.
- `putio-tv-native-legacy` Android TV is retired; its last tag is `android-tv-v2.*`.
- `putio-android`: phones, Android TV and Fire TV, `io.put.putio`; tags `v3.*`. Confirm the installed Fire TV build before routing a sideload.
- Check each other put.io frontend repo's default branch before routing (for example, `putio-sync` ships from `v2` and `putio-sync-desktop` ships from `master`).

## Sentry project to repo

Route by project and release prefix:

- `web-app` (`app@`), `web-www` (`www@`), `web-auth` (`auth-app@`): `putio-web`.
- `web-tv` `tv@1.*`: `putio-tv-legacy`. `tv@0.0.0`: `putio-web` `apps/tv`.
- `tvos` `com.putio.tvOS@2.*`: `putio-tv-native-legacy`.
- `ios` `com.putio.tvOS@3.*`: `putio-ios` `legacy`. `io.put.putio@4.*`: `putio-ios` `main`.
- `ios` `com.putio.tvOS@2.*`: old App Store builds with no tag. Check the release before you route.
- `android-tv` `io.put.putio@3.*`: `putio-android`.
- `android-tv` `io.put.putio@2.*`: retired `putio-tv-native-legacy` Android builds. No code fix.
- `roku` `putio-roku@*`: `putio-roku`.
- A `+<sha>` release suffix is a commit. Find its repo with `git cat-file -e <sha>` in a fetched, non-shallow clone.

## Find the user's signals

- Sentry and PostHog hold no PII. An email or username finds nothing there.
- Get the put.io user ID from the support tool's contact record first.
- PostHog: query events where `distinct_id` is the user ID.
- Check `app`, `app_version`, `runtime`, `os_version`, and `video_player`.
- `putio-tv-legacy` PostHog sends only `app_opened`. No playback events is normal there.
- `putio-web` `apps/tv` PostHog emits `app: "tv"`, `playback_started`, and the signed-in user ID as `distinct_id`.
- Sentry: search `user.id:<id>` across projects, then filter by the reported release.
- `putio-web` `apps/tv` Sentry events carry no user ID. Match them by time window, release, and OS.
- A stalling or buffering stream usually raises no error.
- For a stall with no error, recommend to support that the user try another video player or playback method. State that no error was found.
