## Devvit React Starter

A starter to build web applications on Reddit's developer platform

- [Devvit](https://developers.reddit.com/): A way to build and deploy immersive games on Reddit
- [Vite](https://vite.dev/): For compiling the webView
- [React](https://react.dev/): For UI
- [Hono](https://hono.dev/): For backend logic
- [Tailwind](https://tailwindcss.com/): For styles
- [TypeScript](https://www.typescriptlang.org/): For type safety

## Getting Started

> Make sure you have Node 22 downloaded on your machine before running!

1. Run `npm create devvit@latest --template=react`
2. Go through the installation wizard. You will need to create a Reddit account and connect it to Reddit developers
3. Copy the command on the success page into your terminal

## Commands

- `npm run dev`: Starts a development server where you can develop your application live on Reddit.
- `npm run build`: Builds your client and server projects
- `npm run deploy`: Uploads a new version of your app
- `npm run launch`: Publishes your app for review
- `npm run login`: Logs your CLI into Reddit
- `npm run type-check`: Type checks, lints, and prettifies your app

## Local puzzle solver

Use Node 24 or newer. Run `npm run solve -- --list` to list the built-in puzzles.
Run `npm run solve -- classic-four-v1` to print the fastest time and one solution, including return trips.

To check a new puzzle, save JSON like this to a file and run `npm run solve -- ./puzzle.json`:

```json
{
  "rideTimes": [1, 2, 4, 6],
  "drivers": [0, 1],
  "pairingRules": [{ "pair": [1, 2], "mustBeWith": 0 }]
}
```

Guests start in the valley. Guest indices 0, 1, 2 correspond to A, B, C on the board.
Each ride needs a driver and holds one or two guests. Each guest has a speed they’re comfortable with. The car travels at the slower guest’s speed.
Use `"pairingRules": []` if guests can mix freely. The example requires A whenever B and C are together.
Adding `{ "pair": [1, 3], "mustBeWith": 0 }` to the list also requires A whenever B and D are together.
The solver calculates the minimum independently of any supplied `fastestTime`.
Exit codes are 0 for a solution, 1 for an unsolvable puzzle and 2 for invalid input.

## Puzzle files

Each playable puzzle has one JSON file in `src/shared/puzzles/`. Copy a puzzle file, give the copy a unique versioned ID, and edit its title, start heading, guest names, ride times, drivers, and pairing rule. Guest indices refer to positions in the `names` and `rideTimes` arrays. Keep one name and one time per guest.

Run `npm run solve -- src/shared/puzzles/classic-four-v1.json` (substitute your new path). Set `fastestTime` to the calculated minimum. Register the file in the imports and `puzzles` array in `src/shared/rides.ts` to include it in the app build. The development selector, moderator stage list, game, server score checks and solver then use the same definition. Practice stays in the development selector. Reddit posts store only the puzzle ID. For a rule change that should apply only to new posts, create a new versioned ID.
