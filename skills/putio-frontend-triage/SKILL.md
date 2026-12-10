---
name: putio-frontend-triage
description: "Triage or route a put.io frontend bug report, Sentry alert, or QA finding to its repo, branch, and build. Use before you investigate or file a put.io app, TV, or web bug. Fixing the bug belongs to putio-frontend-dev; SDK contract bugs belong to putio-sdk-dev; backend bugs belong to the put.io backend."
---

# put.io frontend triage

Target repo `AGENTS.md` files and current tags win over this skill.

## Route a report

1. Get the app, platform, version or build, and the failure time.
2. Match the version or build to a repo tag before you pick a repo: `git ls-remote --tags origin '*<build>*'`.
3. Pick the branch line below. Confirm the bug on its live code path.
4. Read the repo's `AGENTS.md`, recent merged PRs, and closed issues.
5. Check [rejected approaches](./references/rejected.md) before you propose a fix.
6. File one verified problem where the team's frontend tracking workflow says.
7. Public issues and PRs carry no customer details and no links to private sources.

## Branch lines

- `putio-ios` `main`: SwiftUI rewrite for iOS, watchOS, and tvOS (TestFlight betas).
- `putio-ios` `legacy`: 3.x UIKit App Store app; tags `v3.*`. Its bundle ID is `com.putio.tvOS`.
- `putio-tv-native-legacy`: Apple TV 2.x; tags `apple-tv-v2.*`.
- An Apple TV build with no `apple-tv-v2.*` tag: check `putio-ios` `main` (`Apps/tvOS`).
- `putio-tv-native-legacy` Android TV is retired; its last tag is `android-tv-v2.*`.
- `putio-android`: phone and Android TV, `io.put.putio`; tags `v3.*`.
- Other put.io frontend repos ship from `main`.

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
- A `+<sha>` release suffix is a commit. Find its repo with `git cat-file -e <sha>`.

## Find the user's signals

- Sentry and PostHog hold no PII. An email or username finds nothing there.
- Get the put.io user ID from the support tool's contact record first.
- PostHog: query events where `distinct_id` is the user ID.
- Check `app`, `app_version`, `runtime`, `os_version`, and `video_player`.
- `putio-tv-legacy` sends only `app_opened`. No playback events is normal there.
- Sentry: search `user.id:<id>` across projects, then filter by the reported release.
- `putio-web` `apps/tv` events carry no user ID. Match them by time window, release, and OS.
- A stalling or buffering stream usually raises no error.
- For a stall with no error, suggest another video player or playback method. Say that you found no error.
