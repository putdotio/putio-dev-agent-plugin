# Played state

Read before changing how a player saves `start_from`, marks a file played, or
reads the "Mark as played after" setting (`played_threshold_percent`).

Every player app implements this rule on its own: the web app and web TV,
tv-legacy, tv-native-legacy, Android, iOS (`main` and `next`), and Roku. Test
changes against the [scenarios](#scenarios) and say which ones you ran.

## Contract

- `start_from` 1 marks a video or audio file played. 0 and 2 to 4 read as not
  started. 5 or more is a resume position in seconds.
- Threshold choices are Any progress (0), 80, 90 (default) and 95. Show any
  other value the account already holds.
- A session that ends at or past the threshold, or fires the player's ended
  event, writes 1.
- A saved position past the threshold writes 1 on open, or once the player
  reports a duration when the API sent none, and playback starts at 0.
- Opening a played file starts a rewatch at 0. The mark stays 1 until the
  rewatch saves a position.
- Any progress keeps resume and shows the played eye on any saved position.

## Proposed rules

Apps disagree on these four. They are proposals and not yet approved: do not
change an app to match unless the task asks for it.

| Rule                                               | Proposed                          | Differs today                                                           |
| -------------------------------------------------- | --------------------------------- | ----------------------------------------------------------------------- |
| Rewatch gate                                       | A position at 60 s or later saves | iOS `main` and `next`, tv-legacy (61 s or later)                        |
| Threshold 100                                      | **Open**, see below               | web app and web TV, Android (position >= duration); others ended only   |
| Rewatch past the threshold                         | No write; the mark stays 1        | Android, iOS, tv-legacy, tv-native-legacy, Roku (save the raw position) |
| Bad threshold (out of range, non-integer, missing) | Fall back to 90                   | Android, iOS, Roku (clamp to 0–100)                                     |

- Rewatch gate: "a replay under 60 s keeps 1". iOS uses `> 60`
  ([main](https://github.com/putdotio/putio-ios/blob/8afb2013dd/Putio/Features/MediaPlayers/PlayedRule.swift#L69),
  [next](https://github.com/putdotio/putio-ios/blob/3054c37ceb/Packages/PutioCore/Sources/PutioDomain/Playback/VideoPositionReporter.swift#L198));
  [Android](https://github.com/putdotio/putio-android/blob/11d39c5e06/domain/playback/src/main/kotlin/io/putdotio/android/playback/PlaybackPositionWriter.kt#L161-L167)
  and [Roku](https://github.com/putdotio/putio-roku/blob/96a78f994e/components/shared/PlayedState.brs#L120)
  use `>= 60`.
- Threshold 100 is open. Waiting for the ended event
  ([iOS](https://github.com/putdotio/putio-ios/blob/3054c37ceb/Packages/PutioCore/Sources/PutioDomain/Playback/PlayedRule.swift#L27-L30),
  [Roku](https://github.com/putdotio/putio-roku/blob/96a78f994e/components/shared/PlayedState.brs#L89-L98))
  misses one case: Chromium fires no `ended` after a paused seek to the end, so
  web would keep the position. Counting position >= duration
  ([Android](https://github.com/putdotio/putio-android/blob/11d39c5e06/core/common/src/main/kotlin/io/putdotio/android/files/PlayedThreshold.kt#L9-L11))
  covers it. Leave each app as it is until the product call lands.
- Rewatch past the threshold: a raw save flips the eye off until the session
  closes or the next open heals it
  ([Android](https://github.com/putdotio/putio-android/blob/11d39c5e06/domain/playback/src/main/kotlin/io/putdotio/android/playback/PlaybackPositionWriter.kt#L161-L169),
  [Roku](https://github.com/putdotio/putio-roku/blob/96a78f994e/components/shared/PlayedState.brs#L115-L121)).
- Bad threshold: clamping turns -5 into Any progress and 150 into 100, which
  the user never picked
  ([Android](https://github.com/putdotio/putio-android/blob/11d39c5e06/core/common/src/main/kotlin/io/putdotio/android/files/PlayedThreshold.kt#L16),
  [iOS](https://github.com/putdotio/putio-ios/blob/3054c37ceb/Packages/PutioCore/Sources/PutioDomain/Playback/PlayedRule.swift#L18),
  [Roku](https://github.com/putdotio/putio-roku/blob/96a78f994e/components/shared/PlayedState.brs#L28-L33)).

## Scenarios

Duration 300 s and threshold 90 (mark at 270 s) unless a row says otherwise.
Each progress event is one save tick, past the app's save interval. Writes
list the `start_from` values sent, without writes equal to the current server
value.

| Scenario                            | Setup                                | Events                                                          | Writes            | Rule     |
| ----------------------------------- | ------------------------------------ | --------------------------------------------------------------- | ----------------- | -------- |
| Open played, leave at 30 s          | `start_from` 1                       | progress 30, close                                              | none; starts at 0 | Contract |
| Replay after the end, leave at 15 s |                                      | progress 100, ended, restart, progress 15, close                | 100, 1            | Contract |
| Background past threshold, rewind   |                                      | progress 100, seek 280, background, seek 20, progress 20, close | 100, 1            | Contract |
| Audio without API duration, healed  | audio, no duration, `start_from` 280 | player reports 300, close                                       | 1; starts at 0    | Contract |
| Any progress, play to the end       | threshold 0                          | progress 100, ended, close                                      | 100, 1            | Contract |
| Rewatch gate at 59 s                | `start_from` 1                       | progress 59, close                                              | none              | Proposed |
| Rewatch gate at 60 s                | `start_from` 1                       | progress 60, close                                              | 60                | Proposed |
| Rewatch, seek past threshold        | `start_from` 1                       | seek 280, progress 280, close                                   | none              | Proposed |
| Threshold 150                       | threshold 150                        | seek 280, close                                                 | 1                 | Proposed |
| Threshold -5                        | threshold -5                         | seek 280, close                                                 | 1                 | Proposed |
| Threshold missing                   | no threshold                         | seek 280, close                                                 | 1                 | Proposed |
| Threshold 100, close at the end     | threshold 100                        | progress 100, seek 300, close                                   | open              | Open     |
| Threshold 100, ended                | threshold 100                        | progress 100, ended, close                                      | 100, 1            | Contract |
