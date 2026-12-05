import test from 'node:test';
import assert from 'node:assert/strict';
import { puzzles, stageIds, finishScore } from '../src/shared/rides.ts';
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
