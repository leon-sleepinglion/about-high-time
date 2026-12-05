# About High Time: one-pager

Status: concept v3, 30 November 2026. Not validated yet.

## Context

| Item | Value |
|---|---|
| Hackathon | [Reddit's Game of the Day Hackathon](https://redditgameofday2026.devpost.com) ([rules](https://redditgameofday2026.devpost.com/rules)) |
| Deadline | 8 December 2026, 6:00 pm Pacific Time |
| Platform | [Devvit Web](https://developers.reddit.com/docs/capabilities/devvit-web/devvit_web_overview) |
| Judging | Delightful UX, Polish, Reddit-y, Daily Content (equal weight) |
| Repo and app name | `about-high-time` |
| Post title format | `About High Time #12` |

## Pitch

The mountain cable car closes soon. Move all the guests from the valley to the summit in the fewest minutes. Some guests cannot stay together, and not all guests can operate the car.

It is a daily logic puzzle from the [river crossing](https://en.wikipedia.org/wiki/River_crossing_puzzle) family, with a different skin and a mix of rule modules. One session takes 2 to 4 minutes.

## Rules

### Base rules (always on)

- The car has a seat limit, and it does not move empty.
- Each trip is one leg between two adjacent stops.
- Each trip costs minutes. The default is 1 minute.

### Modules in the first iteration

| Module | Rule | Badge on the guest | Classic source |
|---|---|---|---|
| Conflict | A cannot be with B without their guard, at a stop or in the car | Link icon. A tap highlights the other guest. | Wolf, goat, cabbage |
| Driver | Only guests with a key can operate the car | Key | Jealous husbands |
| Clock | Each guest has a boarding time. A trip costs the time of the slowest guest in the car. | Number | [Bridge and torch](https://en.wikipedia.org/wiki/Bridge_and_torch_problem) |
| Mid-station | A third stop with limited platform space | None (it is on the map) | Island variants |

### Not supported in the first iteration (reference only)

| Module | Rule | Classic source |
|---|---|---|
| Weight | The car has a weight limit | Soldiers and boys |
| Ratio | Group A must not be outnumbered by group B | Missionaries and cannibals |

### Useful module pairs

- Conflict + Clock: the fast guest is also the guard.
- Driver + Clock: the only driver is slow.
- Mid-station + Conflict: the middle platform is a place to isolate one guest.

## Score

- One score for all days: **minutes**. Without Clock, each trip costs 1 minute, so minutes equal trips.
- **Par** is the minimum number of minutes for the puzzle. The solver calculates it. The UI shows it as "Best".
- Rank order: minutes against par, then mistakes, then solve time.

## Daily content

| Day | Modules | Guests |
|---|---|---|
| Mon | Conflict | 3 |
| Tue | Driver | 4 |
| Wed | Clock | 4 |
| Thu | Conflict + Driver | 4 to 5 |
| Fri | Clock + one other | 5 |
| Sat | Mid-station + one other | 5 |
| Sun | Three or four modules | 5 to 6 |

- All players get the same puzzle on the same day.
- Difficulty metric from the solver: par length, dead-end states, "bring a guest back" moves, number of optimal paths.
- Each shipped puzzle gets one manual playtest.
- Replay value: after a solve above par, the end card offers "Try for best".

## Screens

```
START                  PLAY                    END (one card)
+----------------+     +----------------+      +--------------------+
| About High Time|     | SUMMIT  [goat] |      | #12 solved         |
| #12, Thu       |     |    |           |      | 9 min (best 9)     |
| Conflict+Driver|     |  [car 2]  4min |      | 0 errors, streak 5 |
| Streak: 4      |     |    |           |      | [community chart]  |
|                |     | VALLEY [wolf]  |      | [Comment result]   |
|    [ Play ]    |     | [Undo] [Reset] |      | Join   Try for best|
+----------------+     +----------------+      +--------------------+
```

| Reddit tip | How we apply it |
|---|---|
| Intuitive onboarding | A new player gets the 3-guest Conflict puzzle first, with one caption line. Badges show the rules before a mistake. A rule break plays a short animation and the move is undone. A new module first appears alone on an easy day. |
| Visual craft | One palette (dusk mountain), one typeface, one art style. Icon and shape for each rule, never colour alone. Tap targets of 44 px minimum ([WCAG 2.5.5](https://www.w3.org/WAI/WCAG21/Understanding/target-size.html)). Text contrast of 4.5:1 minimum ([WCAG 1.4.3](https://www.w3.org/WAI/WCAG21/Understanding/contrast-minimum.html)). |
| Calibrated daily content | Weekly curve, solver difficulty metric, manual playtest. |
| Focused gameplay | Start screen: name, date and number, modules of the day, streak, one Play button. In play: guests, car, minute counter, Undo, Reset. Nothing else. |
| Clear end state | One result card. The primary action puts a result line without spoilers in the comment box. Secondary: join the subreddit, try for best. |

Result line: `About High Time #12: 9 min (best 9), 0 errors`

## Reddit features

- Comments: the result line, without spoilers.
- Community chart: how many minutes the other players used.
- User flair: streak length.
- Daily post: a scheduled job makes the post each day.

## Stack and architecture

Devvit React starter: Devvit Web + React + Vite + Hono + Tailwind + TypeScript. Redis for storage. Go for the offline generator.

```
Go CLI (offline)                 Devvit app
+----------------------+         +--------------------------------+
| generate puzzle      |         | src/shared  rule engine (TS)   |
| Dijkstra: solve, par |  JSON   | src/server  Hono, /api/*, Redis|
| grade difficulty     | ------> | src/client  React + Tailwind   |
+----------------------+         +--------------------------------+
```

- The rule engine is in `src/shared`, so the client and the server use the same code.
- The client sends the move list. The server replays it with the rule engine and calculates the score. Thus a client cannot send a false score.
- Platform limits: all server endpoints start with `/api/`, 30 s maximum request time, 4 MB maximum payload.

| Endpoint | Function |
|---|---|
| `GET /api/puzzle` | Puzzle for the date of the post, and the state of the player |
| `POST /api/result` | Verify the move list, save the score and the streak |
| `GET /api/stats` | Community chart for the day |

Search space: the state is the stop of each guest plus the stop of the car. With 6 guests and 3 stops that is 3^6 x 3 = 2,187 states.

Puzzle format:

```json
{
  "day": 12,
  "stops": ["valley", "summit"],
  "seats": 2,
  "guests": [
    {"id": "guide", "driver": true,  "minutes": 1},
    {"id": "wolf",  "driver": false, "minutes": 1},
    {"id": "goat",  "driver": false, "minutes": 1}
  ],
  "conflicts": [{"a": "wolf", "b": "goat", "guard": "guide"}],
  "par": 9
}
```

## Decisions

| Topic | Decision |
|---|---|
| Name | About High Time |
| Art | Leonardo.AI, at the end of development. Plain shapes and text labels until then. |
| Clock theme | Boarding time |
| Player-made puzzles | Stretch goal, after the core game is stable |
| Backend language | Node only on Devvit. Go is for the offline generator. |

## Plan

1. **Validate the idea.** Go generator and solver, 10 text puzzles, paper test.
2. **Core game.** Rule engine in TypeScript, play screen with plain shapes, Undo and Reset.
3. **Server.** Puzzle endpoint, result check, Redis, streaks, daily post.
4. **Start and end screens.** Result card, comment action, community chart.
5. **Art and polish.** Leonardo.AI assets, animation, accessibility check.
6. **Submission.** README, public demo post, optional video of less than 1 minute. Upload only, do not publish.

## Risks and open items

| Item | Note |
|---|---|
| Trial and error | The state space is small. The best-score target and the mistake count must supply the challenge. |
| Prior art | [Magical Ferry](https://magicalferry.com/) is a daily river crossing game on the web, not on Reddit. |
| AI-generated look | Reddit gives lower scores to a UI that looks AI-generated. Use one fixed style and manual clean-up. Check the rules on generated assets. |
| Name checks | Confirm that `r/AboutHighTime` is free and that `about-high-time` is in the Devvit app name limits. |
| Devvit docs | Not all Devvit pages are verified. Confirm the scheduler, flair, and comment APIs before step 3. |
