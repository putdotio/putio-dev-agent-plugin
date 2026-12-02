---- MODULE PlayedState ----
\* One player session of a put.io file and the start_from values it writes.
\* Rules and scenarios: ../played-state.md.
\* Bounds: a 300 s file; positions are the landmarks the rules name, not seconds.
\* A write of the value already stored is not sent, so it does not show.
EXTENDS Integers

CONSTANTS
  Thresholds,      \* "Mark as played after" values, in percent
  StartFroms,      \* start_from values a session can open with
  KeepPlayedLock   \* FALSE drops the 60 s rewatch rule: the negative control

EndPos == 300
Rewatch == 60
MinResume == 5
Positions == {0, 15, 20, 30, 60, 100, 240, 270, 280, 285, 300}
Phases == {"opening", "playing", "background", "ended", "closed"}

VARIABLES
  pct,        \* played_threshold_percent
  startFrom,  \* start_from when the session opened
  dur,        \* duration the app knows: EndPos, or 0 for audio until the player reports it
  phase,
  pos,        \* playback position
  stored,     \* start_from on the server: the last value written
  played,     \* the session counts the file as played
  armed,      \* since it was marked, the position has been at or below Rewatch
  passed      \* since it was marked, the rewatch has passed Rewatch

vars == <<pct, startFrom, dur, phase, pos, stored, played, armed, passed>>

PlayedAt == (EndPos * pct) \div 100
Locked == played /\ ~passed

Mark(p) ==
  /\ stored' = 1 /\ pos' = p
  /\ played' = TRUE /\ armed' = (p <= Rewatch) /\ passed' = FALSE

Move(p) ==
  /\ pos' = p
  /\ armed' = (played /\ (armed \/ p <= Rewatch))
  /\ passed' = (passed \/ (played /\ armed /\ p > Rewatch))
  /\ UNCHANGED played

Init ==
  /\ pct \in Thresholds /\ startFrom \in StartFroms /\ dur \in {0, EndPos}
  /\ phase = "opening" /\ pos = 0 /\ stored = startFrom
  /\ played = FALSE /\ armed = FALSE /\ passed = FALSE

\* The app opens the file and picks where playback starts.
Open ==
  /\ phase = "opening" /\ phase' = "playing"
  /\ IF startFrom = 1 \/ (startFrom >= MinResume /\ dur # 0 /\ startFrom >= PlayedAt)
       THEN Mark(0)
       ELSE /\ Move(IF startFrom >= MinResume THEN startFrom ELSE 0)
            /\ UNCHANGED stored
  /\ UNCHANGED <<pct, startFrom, dur>>

\* The player reports progress.
Progress ==
  /\ phase = "playing"
  /\ \E p \in Positions : p > pos /\ Move(p)
  /\ UNCHANGED <<pct, startFrom, dur, phase, stored>>

\* The periodic save of the position.
Save ==
  /\ phase = "playing" /\ pos >= MinResume /\ pos # stored
  /\ ~(KeepPlayedLock /\ Locked)
  /\ stored' = pos
  /\ UNCHANGED <<pct, startFrom, dur, phase, pos, played, armed, passed>>

\* The user seeks.
Seek ==
  /\ phase \in {"playing", "background"}
  /\ \E p \in Positions : p # pos /\ Move(p)
  /\ UNCHANGED <<pct, startFrom, dur, phase, stored>>

\* The session flush on background or close.
Leave(next) ==
  /\ phase' = next
  /\ IF dur # 0 /\ pos >= PlayedAt THEN Mark(pos)
     ELSE IF KeepPlayedLock /\ Locked THEN UNCHANGED <<stored, pos, played, armed, passed>>
     ELSE /\ stored' = pos
          /\ UNCHANGED <<pos, played, armed, passed>>
  /\ UNCHANGED <<pct, startFrom, dur>>

Background == phase = "playing" /\ Leave("background")

Foreground ==
  /\ phase = "background" /\ phase' = "playing"
  /\ UNCHANGED <<pct, startFrom, dur, pos, stored, played, armed, passed>>

Close == phase \in {"playing", "background", "ended"} /\ Leave("closed")

\* The player's ended event.
Ended ==
  /\ phase = "playing" /\ phase' = "ended"
  /\ Mark(EndPos)
  /\ UNCHANGED <<pct, startFrom, dur>>

Replay ==
  /\ phase = "ended" /\ phase' = "playing"
  /\ Move(0)
  /\ UNCHANGED <<pct, startFrom, dur, stored>>

\* The player reports a duration the API did not have.
DurationReported ==
  /\ dur = 0 /\ phase \in {"playing", "background", "ended"}
  /\ dur' = EndPos
  /\ IF startFrom >= MinResume /\ startFrom >= PlayedAt
       THEN Mark(0)
       ELSE UNCHANGED <<stored, pos, played, armed, passed>>
  /\ UNCHANGED <<pct, startFrom, phase>>

Next ==
  \/ Open \/ Progress \/ Save \/ Seek \/ Background \/ Foreground
  \/ Close \/ Ended \/ Replay \/ DurationReported

Spec == Init /\ [][Next]_vars

TypeOK ==
  /\ pct \in Thresholds /\ startFrom \in StartFroms /\ dur \in {0, EndPos}
  /\ phase \in Phases /\ pos \in Positions
  /\ stored \in Positions \cup StartFroms \cup {1}
  /\ played \in BOOLEAN /\ armed \in BOOLEAN /\ passed \in BOOLEAN

\* A played file keeps 1 until the rewatch passes about 60 s.
PlayedKeepsOne == Locked => stored = 1

\* The player's ended event writes 1.
EndedWritesOne == [][phase # "ended" /\ phase' = "ended" => stored' = 1]_vars

\* A session that ends at or past the threshold writes 1. Threshold 100 is left out.
LeavePastThresholdWritesOne ==
  [][(phase' \in {"background", "closed"} /\ phase' # phase
      /\ dur # 0 /\ pct < 100 /\ pos >= PlayedAt) => stored' = 1]_vars

\* Opening a played file, or one saved past the threshold, starts at 0 and keeps or writes 1.
OpenPlayedStartsAtZero ==
  [][(phase = "opening" /\ phase' = "playing"
      /\ (startFrom = 1 \/ (dur # 0 /\ startFrom >= MinResume /\ startFrom >= PlayedAt)))
     => pos' = 0 /\ stored' = 1]_vars

\* Audio is judged once the player reports a duration.
AudioJudgedOnDuration ==
  [][(dur = 0 /\ dur' # 0 /\ startFrom >= MinResume /\ startFrom >= PlayedAt)
     => pos' = 0 /\ stored' = 1]_vars
====
