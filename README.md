# About High Time

You’ve got a two-seat cable car and a valley full of guests. How fast can you get everyone to the summit? Choose who rides up, who stays behind, and who brings the car back down.

**One JSON file defines each puzzle.** The game reads the guests, ride times, drivers, and pairing rules from [the puzzle folder](src/shared/puzzles/). Our [local solver](tools/solve.mjs) reads the very same file to check whether everyone can reach the summit. If they can, it finds the fastest time and prints the trips in order.

## Play on Reddit

Open a puzzle post on mobile or desktop and tap **Start puzzle**. Everyone who opens that post gets the same challenge.

| Puzzle | What to look for |
| --- | --- |
| [Four-guest classic](https://www.reddit.com/r/about_high_time_dev/comments/1ydaemu/about_high_time_fourguest_classic/) | Start here. Alice is the only driver, every trip takes one minute, and two pairing rules affect who can wait together. |
| [Six guests with different ride times](https://www.reddit.com/r/about_high_time_dev/comments/1ydaen1/about_high_time_six_guests_with_varying_times/) | Three guests can drive. Choosing who comes back can save you several minutes. |
| [Six guests + pairing rule](https://www.reddit.com/r/about_high_time_dev/comments/1ydaen4/about_high_time_six_guests_with_varying_times/) | The same six guests have one extra rule. Chloe and Dana can’t be together without Alex. |

## How to play

<img src="docs/images/mobile-board.png" width="412" alt="Full mobile game board. Alex and Chloe are seated for a 3-minute ride up. The other four guests wait in the valley.">

### Choose your guests

<img src="docs/images/valley-platform.png" width="480" alt="The valley platform. Callout 1 marks Alex’s Driver badge. Callout 2 marks the pairing rule for Chloe and Dana.">

1. **Board the car.** Tap a guest on the platform to fill a seat. Tap a seated guest to put them back. The car holds one or two guests. At least one rider must have the **🔑 Driver** badge.
2. **Check who will be together.** Each pairing rule applies in the car and at both stations. If a trip would leave Chloe and Dana together in the valley without Alex, the car stays put. You can change your riders before spending any minutes.

### Take a ride

<img src="docs/images/cable-car.png" width="480" alt="Alex and Chloe in the cable car. Callout 3 marks Chloe’s 3-minute ride time. Callout 4 marks the Ride up button showing 3 min.">

3. **Check the ride time.** Each guest has a speed they’re comfortable with. The car travels at the slower guest’s speed. Here, Alex takes 1 minute and Chloe takes 3. Together, they take 3 minutes. The **Ride** button shows the cost before you leave.
4. **Ride up, then plan the return.** Tap **Ride up** to reach the summit. If someone is still in the valley, choose a driver at the summit and tap **Ride down**. Return trips count toward your time too. The letters on the mountain map show where each guest is.
5. **Try a different move.** During play, **Undo** restores the previous station and minute count. To start over after a trip, open **••• → Restart puzzle**.

You finish when every guest is at the summit. Take as long as you like to think. Your score counts the minutes spent riding.

## Replay and share

If a faster solution exists, the finish ticket challenges you to beat your time and keeps the target a surprise. Find a fastest solution and the ticket says **Fastest time!** Signed-in players also get a personal best for that puzzle post.

To share a finish, tap **Share score**, review the text, then tap **Post comment**. A score by itself goes under the pinned score thread. Add a message to post it as a top-level comment. You can replay after any finish.

## Create a puzzle post

Moderators can open the **•••** menu beside **Mod Tools** on the subreddit page, select **Create puzzle post**, choose a stage, and confirm. The post stores its puzzle ID so it opens the same stage on later visits.

## Develop and test

The game runs inside Reddit with Devvit Web. The client and server share the puzzle definitions and pairing rules. The server replays completed trips to verify a score before saving a personal best or sharing a result.

From the project root, use Node.js 24 or newer and run `npm ci`. To playtest on Reddit, run `npm run login`, then `npm run dev` with a Reddit account that has access to the app and its test subreddit.

| Command | Purpose |
| --- | --- |
| `npm run build` | Build the client and server. |
| `npm run test:types` | Check TypeScript types. |
| `npm run lint` | Run the linter. |
| `node --test tools/solve.test.mjs` | Check the puzzle catalog, solver, and guest portraits. |

## Design and verify a puzzle

Each stage has one file in [the puzzle folder](src/shared/puzzles/). Copy a file, give it a unique ID, and edit the guests, ride times, drivers, or pairing rules. The [field reference](src/shared/puzzles/README.md) explains each field with an example.

The local solver uses Dijkstra’s algorithm to find the fastest time and print one solution, trip by trip. Run it on a built-in stage or a draft JSON file:

```sh
npm run solve -- --list
npm run solve -- src/shared/puzzles/classic-four-v1.json
npm run solve -- ./my-puzzle.json
```

The solver calculates the minimum independently of the file’s `fastestTime`. Its exit code is 0 for a solution, 1 for an unsolvable puzzle, and 2 for invalid input. Once you’ve playtested a draft, set `fastestTime` to the verified minimum and register it in [the puzzle catalog](src/shared/rides.ts) for the next app build.
