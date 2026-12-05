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
