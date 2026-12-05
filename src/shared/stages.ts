export const stages = [
  { id: 'classic-four-v1', title: 'Four-guest classic', heading: 'Four guests. One driver.' },
  { id: 'six-clock-v1', title: 'Six guests with varying times', heading: 'Six guests. Two seats.' },
  { id: 'six-clock-guide-v1', title: 'Six guests with varying times + guide', heading: 'Six guests. One guide.' },
];

export function stageFor(id: unknown) {
  return stages.find(stage => stage.id === id);
}

export function scoreText(stageId:unknown,minutes:number) {
  const title=stageFor(stageId)?.title ?? 'Practice';
  return '🚠 About High Time · '+title+' — everyone reached the summit in '+minutes+' min.';
}
