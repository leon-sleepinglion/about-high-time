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
Run `npm run solve -- classic-four-v1` to print one fastest route, including return trips.

To check a new puzzle, save JSON like this to a file and run `npm run solve -- ./puzzle.json`:

```json
{
  "times": [1, 2, 4, 6],
  "drivers": [0, 1],
  "conflict": { "pair": [1, 2], "guard": 0 }
}
```

Guests start in the valley. Guest indices 0, 1, 2 correspond to A, B, C on the board.
Each ride needs a driver and holds one or two guests. Its cost is the slower guest's time.
Omit `conflict` if guests can mix freely. The example requires A whenever B and C are together.
Adding `"other": 3` to that conflict also requires A whenever B and D are together.
The solver calculates the minimum independently of any supplied `par`.
Exit codes are 0 for a solution, 1 for an unsolvable puzzle and 2 for invalid input.
