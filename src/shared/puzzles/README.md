# Puzzle files

Each JSON file defines one puzzle. Use its `id` as the filename, for example `classic-four-v1.json`. Guest indices start at zero and refer to positions in `names`.

| Field | Meaning |
| --- | --- |
| `id` | Unique puzzle ID stored on the Reddit post. Use a new ID when a rule change should apply only to new posts. |
| `title` | Puzzle name used in the moderator menu and the Reddit post title. |
| `heading` | Short headline on the puzzle’s start screen. |
| `names` | Guest names in board order. The first guest has index 0, the second has index 1, and so on. |
| `times` | One positive whole number per guest, in the same order as `names`. Each ride costs the longest time among its riders, in minutes. |
| `drivers` | Indices of guests who can drive. Each ride needs at least one of them aboard. |
| `conflict` | A guide rule that applies in the car and at both stations. Use `null` for a puzzle with no guide rule. |
| `conflict.pair` | Two guest indices. These guests can be together only when their guide is present. |
| `conflict.guard` | Index of the guest who acts as the guide. |
| `conflict.other` | Optional guest index. This guest and the **first** guest in `pair` also need the guide when together. |
| `par` | Fastest possible total time in minutes. Use the local solver to calculate it. |

In the four-guest classic, `pair: [2, 1]`, `other: 3`, and `guard: 0` mean Charlie needs Alice when with Bob or Daisy. Bob and Daisy can stay together on their own. [See the puzzle file](./classic-four-v1.json).

To check a puzzle, run the solver from the project root:

```sh
npm run solve -- src/shared/puzzles/classic-four-v1.json
```
