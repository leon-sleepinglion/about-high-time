import { pathToFileURL } from 'node:url';
import { readFile } from 'node:fs/promises';
import { pairingViolationAt, puzzles, stageIds } from '../src/shared/rides.ts';

function validate(puzzle) {
  if (!puzzle || typeof puzzle !== 'object' || Array.isArray(puzzle))
    throw new Error('Expected a JSON puzzle object.');
  for (const key of Object.keys(puzzle)) {
    if (
      ![
        'rideTimes',
        'times',
        'drivers',
        'pairingRules',
        'conflict',
        'cast',
        'fastestTime',
        'par',
        'id',
        'names',
        'avatars',
        'title',
        'heading',
      ].includes(key)
    )
      throw new Error('Unknown puzzle field: ' + key);
  }
  for (const [current, legacy] of [
    ['rideTimes', 'times'],
    ['pairingRules', 'conflict'],
    ['fastestTime', 'par'],
  ]) {
    if (current in puzzle && legacy in puzzle)
      throw new Error('Use only ' + current + '.');
  }
  const rideTimes = 'rideTimes' in puzzle ? puzzle.rideTimes : puzzle.times;
  const { drivers, conflict } = puzzle;
  if ('pairingRules' in puzzle && !Array.isArray(puzzle.pairingRules))
    throw new Error('pairingRules must be an array.');

  if (
    !Array.isArray(rideTimes) ||
    !rideTimes.length ||
    !rideTimes.every((t) => Number.isSafeInteger(t) && t > 0)
  )
    throw new Error('rideTimes must contain positive whole minutes.');
  if (
    puzzle.names !== undefined &&
    (!Array.isArray(puzzle.names) ||
      puzzle.names.length !== rideTimes.length ||
      !puzzle.names.every((name) => typeof name === 'string' && name.trim()))
  ) {
    throw new Error('names must contain one nonempty name per guest.');
  }
  const guest = (i) => Number.isInteger(i) && i >= 0 && i < rideTimes.length;
  if (
    !Array.isArray(drivers) ||
    !drivers.every(guest) ||
    new Set(drivers).size !== drivers.length
  )
    throw new Error('drivers must contain distinct zero-based guest indices.');
  const legacy = conflict != null && !Array.isArray(conflict);
  const rules = puzzle.pairingRules ?? (legacy ? [conflict] : (conflict ?? []));
  const companionKey = 'pairingRules' in puzzle ? 'mustBeWith' : 'guard';
  const normalized = [];
  for (const rule of rules) {
    if (
      !rule ||
      typeof rule !== 'object' ||
      Object.keys(rule).some(
        (k) =>
          !(k === 'pair' || k === companionKey || (legacy && k === 'other'))
      )
    )
      throw new Error('Invalid pairing rule.');
    if (!Array.isArray(rule.pair) || rule.pair.length !== 2)
      throw new Error('rule.pair must contain two guest indices.');
    const ids = [...rule.pair, rule[companionKey]];
    if ('other' in rule) ids.push(rule.other);
    if (!ids.every(guest) || new Set(ids).size !== ids.length)
      throw new Error(
        'A pairing rule must reference distinct valid guest indices.'
      );
    normalized.push({ pair: rule.pair, mustBeWith: rule[companionKey] });
    if ('other' in rule)
      normalized.push({
        pair: [rule.pair[0], rule.other],
        mustBeWith: rule[companionKey],
      });
  }
  return { ...puzzle, rideTimes, pairingRules: normalized };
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
    stops: puzzle.rideTimes.map(() => 0),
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
      const trips = [];
      for (let step = state; step.previous; step = step.previous)
        trips.push({
          riders: step.riders,
          from: step.previous.car,
          cost: step.cost,
          elapsed: step.minutes,
        });
      return { fastestTime: state.minutes, trips: trips.reverse() };
    }
    const here = state.stops.flatMap((stop, i) =>
      stop === state.car ? [i] : []
    );
    for (const [index, first] of here.entries()) {
      for (const second of here.slice(index)) {
        const riders = first === second ? [first] : [first, second];
        if (
          !riders.some((i) => puzzle.drivers.includes(i)) ||
          pairingViolationAt(puzzle, state.stops, state.car, riders)
        )
          continue;
        const car = 1 - state.car;
        const stops = [...state.stops];
        for (const i of riders) stops[i] = car;
        const cost = Math.max(...riders.map((i) => puzzle.rideTimes[i]));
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
    console.log('Unsolvable. No solution reaches the summit.');
    process.exitCode = 1;
    return;
  }
  console.log(
    'Fastest time: ' +
      result.fastestTime +
      ' min (' +
      result.trips.length +
      ' trips)'
  );
  const guest = (i) =>
    puzzle.names?.[i] ??
    (i < 26 ? String.fromCharCode(65 + i) : 'Guest ' + (i + 1));
  console.log('Solution:');
  result.trips.forEach(({ riders, from, cost, elapsed }, i) => {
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
