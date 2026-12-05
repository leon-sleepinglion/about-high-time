type Puzzle = {
  times: number[];
  drivers: number[];
  cast: number;
  conflict: { pair: [number, number]; other?: number; guard: number } | null;
  par: number;
};
export const puzzles: Puzzle[] = [
  {
    times: [1, 1, 1],
    drivers: [0],
    cast: 0,
    conflict: { pair: [1, 2], guard: 0 },
    par: 3,
  },
  {
    times: [1, 2, 3, 4, 6, 8],
    drivers: [0, 1, 5],
    cast: 1,
    conflict: null,
    par: 24,
  },
];
puzzles.push({ ...puzzles[1]!, conflict: { pair: [2, 3], guard: 0 }, par: 24 });
puzzles.push({
  times: [1, 1, 1, 1],
  drivers: [0],
  cast: 0,
  conflict: { pair: [2, 1], other: 3, guard: 0 },
  par: 7,
});
export const stageIds = [
  'practice',
  'six-clock-v1',
  'six-clock-guide-v1',
  'classic-four-v1',
];
export function conflictAt(
  puzzle: Puzzle,
  stops: number[],
  car: number,
  riders: number[]
) {
  if (!puzzle.conflict || !riders.length) return '';
  const { pair, other, guard } = puzzle.conflict;
  const unsafe = (group: number[]) =>
    group.includes(pair[0]) &&
    (group.includes(pair[1]) ||
      (other !== undefined && group.includes(other))) &&
    !group.includes(guard);
  if (unsafe(riders)) return 'car';
  const left: number[] = [],
    arriving = [...riders];
  stops.forEach((stop, i) => {
    if (stop !== car) arriving.push(i);
    else if (!riders.includes(i)) left.push(i);
  });
  if (unsafe(left)) return 'platform';
  if (unsafe(arriving)) return 'destination';
  return '';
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
