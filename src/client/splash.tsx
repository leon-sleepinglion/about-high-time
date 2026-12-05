import { stageFor } from '../shared/stages';
import { context, requestExpandedMode } from '@devvit/web/client';
import { createRoot } from 'react-dom/client';
import { drawMap } from './art.js';

drawMap();
const stage = stageFor(context?.postData?.puzzleId);
const heading = document.querySelector('h1');
if (stage && heading) heading.textContent = stage.heading;
const root = document.getElementById('root');
if (root) {
  createRoot(root).render(
    <button className="action primary" onClick={(event) => requestExpandedMode(event.nativeEvent, 'game')}>
      Start puzzle
    </button>
  );
}

if (context?.userId) {
  const stageId = stage?.id ?? 'six-clock-v1';
  void fetch('/api/personal-best?stageId=' + stageId)
    .then(async response => response.ok ? (await response.json()).best : null)
    .then(best => {
      const label = document.getElementById('previous-best');
      if (label && typeof best === 'number') {
        label.textContent = 'Your best · ' + best + ' min';
        label.hidden = false;
      }
    }).catch(() => {});
}
