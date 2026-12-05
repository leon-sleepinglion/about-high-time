import { readdir } from 'node:fs/promises';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  puzzles,
  stageIds,
  violatedRules,
  finishScore,
} from '../src/shared/rides.ts';
import { solve } from './solve.mjs';

for (const [index, puzzle] of puzzles.entries()) {
  test(stageIds[index] + ' returns a playable fastest solution', () => {
    const result = solve(puzzle);
    assert.equal(result.fastestTime, BigInt(puzzle.fastestTime));
    assert.equal(
      finishScore(
        stageIds[index],
        result.trips.map((step) => step.riders)
      ),
      puzzle.fastestTime
    );
  });
}
test('a valid puzzle can have no solution', () => {
  assert.equal(solve({ rideTimes: [1, 2], drivers: [] }), null);
});
test('supports a custom weighted puzzle without a known fastest time', () => {
  assert.equal(
    solve({ rideTimes: [1, 2, 5, 10], drivers: [0, 1, 2, 3] }).fastestTime,
    17n
  );
});
test('rejects invalid guest references', () => {
  assert.throws(() => solve({ rideTimes: [1, 2], drivers: [2] }), /drivers/);
});

test('each puzzle file has one registered ID and matching guest names', async () => {
  const files = await readdir(
    new URL('../src/shared/puzzles/', import.meta.url)
  );
  assert.deepEqual(
    stageIds.map((id) => id + '.json').sort(),
    files.filter((file) => file.endsWith('.json')).sort()
  );
  for (const puzzle of puzzles) {
    assert.equal(puzzle.names.length, puzzle.rideTimes.length);
    assert.ok(puzzle.heading && puzzle.title);
  }
});

test('pairing rules apply independently at each station', () => {
  const first = { pair: [1, 2], mustBeWith: 0 };
  const second = { pair: [3, 4], mustBeWith: 5 };
  const third = { pair: [2, 3], mustBeWith: 1 };
  const puzzle = { pairingRules: [first, second, third] };
  // Moving guest 5 leaves 1 and 2 unguarded. At the destination 5 protects 3 and 4.
  assert.deepEqual(violatedRules(puzzle, [1, 0, 0, 1, 1, 0], 0, [5]), [
    { rule: first, place: 'platform' },
  ]);
  // Guests 0 and 5 exchange roles: 0 arrives to protect the first pair, but 5 stays behind.
  assert.deepEqual(violatedRules(puzzle, [0, 1, 1, 1, 1, 0], 0, [0]), [
    { rule: second, place: 'destination' },
  ]);
  const violations = violatedRules(puzzle, [0, 0, 0, 0, 0, 0], 0, [0, 5]);
  assert.deepEqual(violations, [
    { rule: first, place: 'platform' },
    { rule: second, place: 'platform' },
  ]);
});
test('legacy files still solve and malformed entries in a rule list fail validation', () => {
  const puzzle = { rideTimes: [1, 1, 1, 1], drivers: [0] };
  assert.equal(
    solve({ ...puzzle, conflict: { pair: [2, 1], other: 3, guard: 0 } })
      .fastestTime,
    7n
  );
  assert.throws(
    () =>
      solve({
        ...puzzle,
        pairingRules: [
          { pair: [1, 2], mustBeWith: 0 },
          { pair: [0, 3], mustBeWith: 3 },
        ],
      }),
    /distinct/
  );
});

test('every guest has a portrait in the reusable avatar library', async () => {
  const files = await readdir(new URL('../public/avatars/', import.meta.url));
  for (const group of ['male', 'female']) {
    assert.equal(files.filter(file => file.startsWith(group + '-') && file.endsWith('.svg')).length, 6);
  }
  for (const puzzle of puzzles) {
    assert.equal(puzzle.avatars.length, puzzle.names.length, puzzle.id);
    for (const avatar of puzzle.avatars) assert.ok(files.includes(avatar + '.svg'), avatar);
  }
});
