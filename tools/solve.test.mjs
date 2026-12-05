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
  test(stageIds[index] + ' returns a playable minimum-time route', () => {
    const result = solve(puzzle);
    assert.equal(result.minutes, BigInt(puzzle.par));
    assert.equal(
      finishScore(
        stageIds[index],
        result.route.map((step) => step.riders)
      ),
      puzzle.par
    );
  });
}
test('a valid puzzle can have no solution', () => {
  assert.equal(solve({ times: [1, 2], drivers: [] }), null);
});
test('supports a custom weighted puzzle without a known par', () => {
  assert.equal(
    solve({ times: [1, 2, 5, 10], drivers: [0, 1, 2, 3] }).minutes,
    17n
  );
});
test('rejects invalid guest references', () => {
  assert.throws(() => solve({ times: [1, 2], drivers: [2] }), /drivers/);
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
    assert.equal(puzzle.names.length, puzzle.times.length);
    assert.ok(puzzle.heading && puzzle.title);
  }
});

test('independent guides protect only their own pairs at each station', () => {
  const first = { pair: [1, 2], guard: 0 };
  const second = { pair: [3, 4], guard: 5 };
  const third = { pair: [2, 3], guard: 1 };
  const puzzle = { conflict: [first, second, third] };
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
  const puzzle = { times: [1, 1, 1, 1], drivers: [0] };
  assert.equal(
    solve({ ...puzzle, conflict: { pair: [2, 1], other: 3, guard: 0 } })
      .minutes,
    7n
  );
  assert.throws(
    () =>
      solve({
        ...puzzle,
        conflict: [
          { pair: [1, 2], guard: 0 },
          { pair: [0, 3], guard: 3 },
        ],
      }),
    /distinct/
  );
});
