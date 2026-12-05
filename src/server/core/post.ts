import { reddit } from '@devvit/web/server';

import type { stages } from '../../shared/stages';

export const createPost = async (stage?: (typeof stages)[number]) => {
  return await reddit.submitCustomPost({
    title: 'About High Time · ' + (stage?.title ?? 'Six guests'),
    ...(stage && { postData: { puzzleId: stage.id } }),
    textFallback: { text: (stage?.heading ?? 'Six guests. Two seats.') + ' Get everyone to the summit in the shortest time. Open this post in the Reddit app or on reddit.com to play.' },
  });
};
