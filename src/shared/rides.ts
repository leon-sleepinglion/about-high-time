import practice from './puzzles/practice.json' with { type: 'json' };
import six from './puzzles/six-clock-v1.json' with { type: 'json' };
import guide from './puzzles/six-clock-guide-v1.json' with { type: 'json' };
import classic from './puzzles/classic-four-v1.json' with { type: 'json' };

type GuideRule = { pair: number[]; guard: number };
type Place = 'car' | 'platform' | 'destination';
type Puzzle = {
  id: string;
  title: string;
  heading: string;
  names: string[];
  times: number[];
  drivers: number[];
  conflict: GuideRule[];
  par: number;
};
export const puzzles: Puzzle[] = [practice, six, guide, classic];
export const stageIds = puzzles.map((puzzle) => puzzle.id);
export function violatedRules(
  puzzle: Puzzle,
  stops: number[],
  car: number,
  riders: number[]
) {
  const violations: { rule: GuideRule; place: Place }[] = [];
  if (!puzzle.conflict.length || !riders.length) return violations;
  const left: number[] = [],
    arriving = [...riders];
  stops.forEach((stop, i) => {
    if (stop !== car) arriving.push(i);
    else if (!riders.includes(i)) left.push(i);
  });
  function check(group: number[], place: Place) {
    for (const rule of puzzle.conflict) {
      if (
        rule.pair.every((i) => group.includes(i)) &&
        !group.includes(rule.guard)
      )
        violations.push({ rule, place });
    }
  }
  check(riders, 'car');
  check(left, 'platform');
  check(arriving, 'destination');
  return violations;
}

export function conflictAt(
  puzzle: Puzzle,
  stops: number[],
  car: number,
  riders: number[]
) {
  return violatedRules(puzzle, stops, car, riders)[0]?.place ?? '';
}

export function finishScore(stageId: unknown, moves: unknown) {
  const puzzle = puzzles[stageIds.findIndex((id) => id === stageId)];
  if (!puzzle || !Array.isArray(moves) || !moves.length || moves.length > 4096)
    return;
  const stops = puzzle.times.map(() => 0);
  let car = 0;
  let minutes = 0;
  for (const riders of moves) {
    if (
      !Array.isArray(riders) ||
      riders.length < 1 ||
      riders.length > 2 ||
      new Set(riders).size !== riders.length
    )
      return;
    if (
      !riders.every((i) => Number.isInteger(i) && stops[i] === car) ||
      !riders.some((i) => puzzle.drivers.includes(i))
    )
      return;
    if (
      stops.every((stop) => stop === 1) ||
      conflictAt(puzzle, stops, car, riders)
    )
      return;
    minutes += Math.max(...riders.map((i) => puzzle.times[i]!));
    car = 1 - car;
    for (const i of riders) stops[i] = car;
  }
  if (stops.every((stop) => stop === 1)) return minutes;
}
