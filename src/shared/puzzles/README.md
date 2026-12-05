# Puzzle files

Each JSON file defines one puzzle. Use its `id` as the filename, for example `classic-four-v1.json`. Guest indices start at zero and refer to positions in `names`.

| Field | Meaning |
| --- | --- |
| `id` | Unique puzzle ID stored on the Reddit post. Use a new ID when a rule change should apply only to new posts. |
| `title` | Puzzle name used in the moderator menu and the Reddit post title. |
| `heading` | Short headline on the puzzle’s start screen. |
| `names` | Guest names in board order. The first guest has index 0, the second has index 1, and so on. |
| `avatars` | One portrait ID per guest in `names` order. Pick the intended male or female portrait explicitly, including for names such as Alex or Charlie. IDs are filenames without `.svg` in [the avatar library](../../../public/avatars/). Reuse them across puzzles. |
| `rideTimes` | One positive whole number per guest, in the same order as `names`. Each ride costs the longest time among its riders, in minutes. |
| `drivers` | Indices of guests who can drive. Each ride needs at least one of them aboard. |
| `pairingRules` | List of independent rules. Each applies in the car and at both stations. Use `[]` for no pairing rules. |
| `pairingRules[].pair` | Two distinct guest indices. These two guests can be together only with the guest named by `mustBeWith`. |
| `pairingRules[].mustBeWith` | Index of the guest who must be present when the pair is together. |
| `fastestTime` | Fastest possible total time in minutes. Use the local solver to calculate it. |

In the four-guest classic, the pairs `[1, 2]` and `[2, 3]` both require guest `0`. This means Charlie needs Alice when with Bob or Daisy. Bob and Daisy can stay together on their own. [See the puzzle file](./classic-four-v1.json).

To check a puzzle, run the solver from the project root:

```sh
npm run solve -- src/shared/puzzles/classic-four-v1.json
```
