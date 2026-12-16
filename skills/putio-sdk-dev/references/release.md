# SDK release supply chain

put.io SDKs follow the frontend release policy in the put.io Notion, under
Frontend / Delivery:

- [Delivery model](https://app.notion.com/p/3ded546ba2f58103ae8ce55b0f7a7f9d):
  trusted refs and release identities
- [Release security](https://app.notion.com/p/3ded546ba2f581a39ec9e28f38e6d3fc):
  rulesets, runners, and the supply-chain incident runbook
- [Secrets management](https://app.notion.com/p/3ded546ba2f581e19b74c6d119adb228):
  CI credentials

Check live provider settings before claiming a security posture.

## Before publishing

- Apply Delivery model to refs, triggers, action pins and clean installs.
  Stop if untrusted code can reach credentials or inject an artifact.
- Use the registry's trusted publisher where available. For npm, preserve
  the [shared workflow](https://github.com/putdotio/.github) identity.
- **Order**: run the repo's full verification, inspect the packed package or
  built artifact, then load credentials and publish.
- **Versions**: build versioned releases from the release tag, with manifest
  version, tag, package metadata, and public repo URL aligned.
- **Handoff**: treat the registry package or GitHub Release asset as the
  durable artifact; never promote an Actions artifact. Verify the published
  artifact matches what you inspected, then promote it without rebuilding.
  Record the commit SHA, tag, package version, artifact digest, workflow run,
  and published artifact identity.
