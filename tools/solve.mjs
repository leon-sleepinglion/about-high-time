import { pathToFileURL } from 'node:url';
import { readFile } from 'node:fs/promises';
import { conflictAt, puzzles, stageIds } from '../src/shared/rides.ts';

function validate(puzzle) {
  if (!puzzle || typeof puzzle !== 'object' || Array.isArray(puzzle))
    throw new Error('Expected a JSON puzzle object.');
  for (const key of Object.keys(puzzle)) {
    if (
      ![
        'times',
        'drivers',
        'conflict',
        'cast',
        'par',
        'id',
        'names',
        'title',
        'heading',
      ].includes(key)
    )
      throw new Error('Unknown puzzle field: ' + key);
  }
  const { times, drivers, conflict } = puzzle;
  if (
    !Array.isArray(times) ||
    !times.length ||
    !times.every((t) => Number.isSafeInteger(t) && t > 0)
  )
    throw new Error('times must contain positive whole minutes.');
  if (
    puzzle.names !== undefined &&
    (!Array.isArray(puzzle.names) ||
      puzzle.names.length !== times.length ||
      !puzzle.names.every((name) => typeof name === 'string' && name.trim()))
  ) {
    throw new Error('names must contain one nonempty name per guest.');
  }
  const guest = (i) => Number.isInteger(i) && i >= 0 && i < times.length;
  if (
    !Array.isArray(drivers) ||
    !drivers.every(guest) ||
    new Set(drivers).size !== drivers.length
  )
    throw new Error('drivers must contain distinct zero-based guest indices.');
  const legacy = conflict != null && !Array.isArray(conflict);
  const rules = legacy ? [conflict] : (conflict ?? []);
  const normalized = [];
  for (const conflict of rules) {
    if (
      !conflict ||
      typeof conflict !== 'object' ||
      Object.keys(conflict).some(
        (k) => !(k === 'pair' || k === 'guard' || (legacy && k === 'other'))
      )
    )
      throw new Error('Unknown conflict format.');
    if (!Array.isArray(conflict.pair) || conflict.pair.length !== 2)
      throw new Error('conflict.pair must contain two guest indices.');
    const ids = [...conflict.pair, conflict.guard];
    if ('other' in conflict) ids.push(conflict.other);
    if (!ids.every(guest) || new Set(ids).size !== ids.length)
      throw new Error(
        'The pair, guard and optional other guest must be distinct valid indices.'
      );
    normalized.push({ pair: conflict.pair, guard: conflict.guard });
    if ('other' in conflict)
      normalized.push({
        pair: [conflict.pair[0], conflict.other],
        guard: conflict.guard,
      });
  }
  return { ...puzzle, conflict: normalized };
}

// Keep the cheapest pending arrival at the root of a binary heap.
class Frontier {
  entries = [];
  add(entry) {
    const heap = this.entries;
    let i = heap.length;
    heap.push(entry);
    while (i > 0) {
      const parent = Math.floor((i - 1) / 2);
      if (heap[parent].minutes <= entry.minutes) break;
      heap[i] = heap[parent];
      i = parent;
    }
    heap[i] = entry;
  }
  take() {
    const heap = this.entries;
    const first = heap[0];
    const last = heap.pop();
    if (!heap.length) return first;
    let i = 0;
    while (2 * i + 1 < heap.length) {
      let child = 2 * i + 1;
      if (
        child + 1 < heap.length &&
        heap[child + 1].minutes < heap[child].minutes
      )
        child++;
      if (last.minutes <= heap[child].minutes) break;
      heap[i] = heap[child];
      i = child;
    }
    heap[i] = last;
    return first;
  }
}

export function solve(puzzle) {
  puzzle = validate(puzzle);
  const initial = {
    stops: puzzle.times.map(() => 0),
    car: 0,
    minutes: 0n,
    previous: null,
  };
  const key = (state) => state.car + ':' + state.stops.join('');
  const best = new Map([[key(initial), initial]]);
  const pending = new Frontier();
  pending.add(initial);
  while (pending.entries.length) {
    const state = pending.take();
    if (best.get(key(state)) !== state) continue;
    if (state.stops.every((stop) => stop === 1)) {
      const route = [];
      for (let step = state; step.previous; step = step.previous)
        route.push({
          riders: step.riders,
          from: step.previous.car,
          cost: step.cost,
          elapsed: step.minutes,
        });
      return { minutes: state.minutes, route: route.reverse() };
    }
    const here = state.stops.flatMap((stop, i) =>
      stop === state.car ? [i] : []
    );
    for (const [index, first] of here.entries()) {
      for (const second of here.slice(index)) {
        const riders = first === second ? [first] : [first, second];
        if (
          !riders.some((i) => puzzle.drivers.includes(i)) ||
          conflictAt(puzzle, state.stops, state.car, riders)
        )
          continue;
        const car = 1 - state.car;
        const stops = [...state.stops];
        for (const i of riders) stops[i] = car;
        const cost = Math.max(...riders.map((i) => puzzle.times[i]));
        const next = {
          stops,
          car,
          cost,
          riders,
          minutes: state.minutes + BigInt(cost),
          previous: state,
        };
        const id = key(next);
        const prior = best.get(id);
        if (prior && prior.minutes <= next.minutes) continue;
        best.set(id, next);
        pending.add(next);
      }
    }
  }
  return null;
}

async function main(args) {
  if (args.length === 1 && args[0] === '--list') {
    console.log(stageIds.join('\n'));
    return;
  }
  if (args.length !== 1 || args[0] === '--help') {
    console.log('Usage: npm run solve -- <stage-id | puzzle.json | --list>');
    if (args[0] !== '--help' || args.length !== 1) process.exitCode = 2;
    return;
  }
  const input = args[0];
  const puzzle =
    puzzles[stageIds.indexOf(input)] ??
    JSON.parse(await readFile(input, 'utf8'));
  const result = solve(puzzle);
  if (!result) {
    console.log('Unsolvable. No legal route reaches the summit.');
    process.exitCode = 1;
    return;
  }
  console.log(
    'Fastest time: ' +
      result.minutes +
      ' min (' +
      result.route.length +
      ' trips)'
  );
  const guest = (i) =>
    puzzle.names?.[i] ??
    (i < 26 ? String.fromCharCode(65 + i) : 'Guest ' + (i + 1));
  result.route.forEach(({ riders, from, cost, elapsed }, i) => {
    const direction = from === 0 ? 'Valley → Summit' : 'Summit → Valley';
    console.log(
      i +
        1 +
        '. ' +
        direction +
        ' | ' +
        riders.map(guest).join(' + ') +
        ' | ' +
        cost +
        ' min | total ' +
        elapsed +
        ' min'
    );
  });
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  try {
    await main(process.argv.slice(2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 2;
  }
}
