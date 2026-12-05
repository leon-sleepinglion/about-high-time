import { Hono } from 'hono';
import type { UiResponse } from '@devvit/web/shared';
import { stageFor } from '../../shared/stages';
import { createPost } from '../core/post';

export const forms = new Hono();
forms.post('/create-puzzle', async c => {
  const values = await c.req.json().catch(() => null);
  const selection = values?.stage;
  const stage = stageFor(Array.isArray(selection) && selection.length === 1 ? selection[0] : selection);
  if (!stage) return c.json<UiResponse>({ showToast: 'Choose one puzzle.' });
  try {
    const post = await createPost(stage);
    return c.json<UiResponse>({ navigateTo: 'https://www.reddit.com' + post.permalink });
  } catch {
    return c.json<UiResponse>({ showToast: 'Could not create the puzzle post.' });
  }
});
