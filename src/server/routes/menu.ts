import { Hono } from 'hono';
import type { UiResponse } from '@devvit/web/shared';
import { stages } from '../../shared/stages';

export const menu = new Hono();
menu.post('/post-create', c => c.json<UiResponse>({
  showForm: {
    name: 'createPuzzle',
    form: {
      title: 'Create puzzle post',
      acceptLabel: 'Create post',
      fields: [{
        name: 'stage', label: 'Puzzle', type: 'select', required: true,
        options: stages.map(stage => ({ label: stage.title, value: stage.id })),
        defaultValue: ['six-clock-v1'],
      }],
    },
  },
}));
