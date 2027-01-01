# Runs

A run view answers, from the top: is it all right, does it need me, what is it doing, what did it do.

- **Status first.** Put the state in the title or beside it, with how long it has lasted. "Waiting for you, 4 min" needs no spinner.
- **Waiting is not working.** Show time spent waiting for a person differently from time spent working. It is usually the largest part, and the one a team can fix.
- **Keep failures.** A retried call shows every attempt and its error. Do not replace the failure with the success.
- **Group by step, not by event.** People read steps. Tool calls sit inside them, folded until something is wrong.
- **Cost is part of the state.** Show what has been spent beside the limit, before it is reached.
- **Follow, but let go.** Scroll with new events until the person scrolls up. Then stay, and offer a way back to live.
- **End clearly.** `AgentHandoffBanner` says what changed, what state things are in, and the next one to three actions. A run that just stops looks broken.
- **Stop is always there.** `KillSwitch` stays in reach during a run. After stopping, say what finished, what did not, and what was left behind.

## States every run view needs

Not started, running, waiting for you, paused, failed with the error, finished, and finished with some of it refused. Design the empty and the failed one, not only the busy one.
