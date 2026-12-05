import { Hono } from 'hono';
import { context, reddit, redis } from '@devvit/web/server';
import { isT1, type T3 } from '@devvit/shared-types/tid.js';
import { stageIds, finishScore } from '../../shared/rides';
import { scoreText } from '../../shared/stages';

export const scores = new Hono();

async function scoreThread(postId: T3) {
  const key = 'score-thread:' + postId;
  let id = await redis.get(key);
  if (!isT1(id)) {
    const claim = await redis.set(key + ':create', 'pending', {
      nx: true,
      expiration: new Date(Date.now() + 60_000),
    });
    if (!claim) throw new Error('Score thread creation is pending');
    id = await redis.get(key);
    if (!isT1(id)) {
      const prompt = await reddit.submitComment({
        id: postId,
        text: '🚠 Summit times | Share your finish here. Keep the solution a surprise for the next player.',
        runAs: 'APP',
      });
      id = prompt.id;
      await redis.set(key, id);
    }
  }
  if (!isT1(id)) throw new Error('Invalid score thread');
  const parent = await reddit.getCommentById(id);
  if (parent.removed || parent.locked)
    throw new Error('Score thread is closed');
  if (!parent.stickied) await parent.distinguish(true);
  return parent.id;
}

scores.post('/score-comment', async (c) => {
  const { postId, userId, postData } = context;
  if (!postId || !userId) return c.json({ error: 'Sign in to share.' }, 401);
  const body = await c.req.json().catch(() => null);
  if (
    !body ||
    typeof body.note !== 'string' ||
    body.note.length > 400 ||
    typeof body.id !== 'string' ||
    !/^[a-f0-9-]{36}$/i.test(body.id) ||
    (postData?.puzzleId && postData.puzzleId !== body.stageId)
  ) {
    return c.json({ error: 'Invalid result.' }, 400);
  }
  const minutes = finishScore(body.stageId, body.moves);
  if (minutes === undefined) return c.json({ error: 'Incomplete solution.' }, 400);
  const key = ['score-comment', postId, userId, body.id].join(':');
  if ((await redis.get(key)) === 'posted') return c.json({ posted: true });
  if (
    !(await redis.set(key, 'posting', {
      nx: true,
      expiration: new Date(Date.now() + 60_000),
    }))
  ) {
    return c.json({ error: 'Comment pending.' }, 409);
  }
  const note = body.note.trim();
  try {
    const parent = note ? postId : await scoreThread(postId);
    const summary = scoreText(body.stageId, minutes);
    await reddit.submitComment({
      id: parent,
      text: note ? summary + '\n\n' + note : summary,
      runAs: 'USER',
    });
  } catch (error) {
    console.error('Could not post game score', error);
    await redis.del(key);
    return c.json({ error: 'Could not post comment.' }, 503);
  }
  await redis.set(key, 'posted', {
    expiration: new Date(Date.now() + 86400_000),
  });
  return c.json({ posted: true });
});

function personalBestKey(stageId: unknown) {
  if (!context.userId || !context.postId || typeof stageId !== 'string' ||
      !stageIds.includes(stageId) || (context.postData?.puzzleId && context.postData.puzzleId !== stageId)) return;
  return ['best', context.postId, stageId, context.userId].join(':');
}
scores.get('/personal-best', async c => {
  const key = personalBestKey(c.req.query('stageId'));
  if (!key) return c.json({ error: 'Invalid player or puzzle.' }, 400);
  const [best] = await redis.zRange(key, 0, 0);
  return c.json({ best: best?.score ?? null });
});
scores.post('/personal-best', async c => {
  const body = await c.req.json().catch(() => null);
  const key = personalBestKey(body?.stageId);
  const minutes = finishScore(body?.stageId, body?.moves);
  if (!key || minutes === undefined) return c.json({ error: 'Invalid finish.' }, 400);
  // Distinct times are distinct members, so concurrent finishes can only lower the minimum.
  await redis.zAdd(key, { member: String(minutes), score: minutes });
  await redis.zRemRangeByRank(key, 1, -1);
  const [best] = await redis.zRange(key, 0, 0);
  return c.json({ best: best?.score ?? minutes });
});
