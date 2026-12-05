import { puzzles } from './rides';

export const stages = puzzles.filter(puzzle => puzzle.id !== 'practice');

export function stageFor(id: unknown) {
  return stages.find(stage => stage.id === id);
}

export function scoreText(stageId:unknown,minutes:number) {
  const title=stageFor(stageId)?.title ?? 'Practice';
  return '🚠 About High Time · '+title+' — everyone reached the summit in '+minutes+' min.';
}
