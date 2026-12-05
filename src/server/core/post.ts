import { reddit } from '@devvit/web/server';

export const createPost = async () => {
  return await reddit.submitCustomPost({
    title: 'About High Time · Six guests',
    textFallback: { text: 'Six guests. Two seats. Get everyone to the summit in the shortest time. Open this post in the Reddit app or on reddit.com to play.' },
  });
};
