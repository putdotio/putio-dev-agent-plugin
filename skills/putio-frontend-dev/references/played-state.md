# Played state

Read before changing how a player saves `start_from` or marks a file played.

Each player app implements this on its own. Run the scenarios below against
the app you change, and name the ones you ran.

## Rules

- `start_from` 1 means played. 0 and 2 to 4 mean not started. 5 or more is a
  resume position in seconds.
- "Mark as played after" (`played_threshold_percent`) is Any progress (0), 80,
  90 (default) or 95.
- The player's ended event writes 1. So does a session that ends at or past
  the threshold.
- Opening a file saved past the threshold writes 1 and starts at 0. When the
  API has no duration (always for audio, sometimes for video), judge it once
  the player reports one, and save no position while playback runs on past
  that point.
- Any progress keeps resume: every saved position shows as played, and only
  the ended event writes 1. The two threshold rules above apply from 80 up.
- Opening a played file starts at 0. The mark stays 1 until the rewatch passes
  about 60 s.

## Known differences

Apps differ on these edge cases. Leave them as they are unless the task asks.

- Rewatch past the threshold: web keeps 1; the other apps save the position
  until close.
- Bad threshold values: web and the TV apps fall back to 90; Android, iOS and
  Roku clamp to 0–100.
- Threshold 100: web and Android count position at the end; the other apps
  wait for the ended event.
- Audio on Roku: no resume and no played mark (putdotio/putio-roku#209).

## Scenarios

A 300 s video at threshold 90 (played at 270 s) unless the row says otherwise.
Writes are the `start_from` values the app sends.

| Scenario                         | Setup                                | Steps                                                  | Expect                     |
| -------------------------------- | ------------------------------------ | ------------------------------------------------------ | -------------------------- |
| Play to the end                  |                                      | play to 100 s, ended, close                            | writes 100, 1              |
| Leave past the threshold         |                                      | play to 100 s, seek to 280 s, close                    | writes 100, 1              |
| Open a played file               | `start_from` 1                       | play to 30 s, close                                    | starts at 0, no write      |
| Replay after the end             |                                      | play to 100 s, ended, replay, play to 15 s, close      | writes 100, 1              |
| Background past threshold        |                                      | play to 100 s, seek to 280 s, background, seek to 20 s | writes 100, 1              |
| Open a file saved past threshold | `start_from` 280                     | open                                                   | writes 1, starts at 0      |
| Audio without an API duration    | audio, no duration, `start_from` 280 | player reports 300 s                                   | writes 1, starts at 0      |
| Video without an API duration    | video, no duration, `start_from` 280 | player reports 300 s, play to 290 s, close             | writes 1, starts at 0      |
| Any progress, play to the end    | threshold 0                          | play to 100 s, ended, close                            | writes 100, 1              |
| Any progress, leave mid-file     | threshold 0, `start_from` 100        | play to 150 s, close                                   | resumes at 100, writes 150 |
