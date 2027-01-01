import type { NextApiRequest, NextApiResponse } from 'next';

const SUPABASE_URL = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim();
const SUPABASE_KEY = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '').trim();
const ADMIN_PASS = '20090401';
async function sb(path: string, options: RequestInit = {}) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...options,
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
      ...(options.headers || {}),
    },
  });
  if (!res.ok) throw new Error(await res.text());
  const text = await res.text();
  return text ? JSON.parse(text) : [];
}

function checkAdmin(password: string) {
  if (String(password || '').trim() !== ADMIN_PASS) throw new Error('Wrong admin password.');
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const { httpMethod = 'GET', path = '', body = {} } = req.body || {};
  const cleanPath = String(path).split('?').at(0) || '';

  try {
    // 3. Visitor Notes
    if (cleanPath === '/api/notes' && httpMethod === 'POST') {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      await sb('kv_store', {
        method: 'POST',
        body: JSON.stringify({
          key: `note:${id}`,
          value: {
            id,
            name: String(body.name || 'Anonymous').trim() || 'Anonymous',
            message: String(body.message || '').trim(),
            createdAt: new Date().toISOString(),
          },
        }),
      });
      return res.json({ ok: true });
    }

    if (cleanPath.startsWith('/api/notes/') && httpMethod === 'DELETE') {
      checkAdmin(body.password);
      const id = cleanPath.replace('/api/notes/', '');
      await sb(`kv_store?key=eq.note:${encodeURIComponent(id)}`, { method: 'DELETE' });
      return res.json({ ok: true });
    }

    // 4. Spotify Music
    if (cleanPath === '/api/music' && httpMethod === 'GET') {
      const rows = await sb('kv_store?key=like.track:*');
      const items = rows
        .map((r: any) => r.value)
        .sort((a: any, b: any) => b.createdAt.localeCompare(a.createdAt));
      return res.json({ items, tracks: items });
    }

    if (cleanPath === '/api/music' && httpMethod === 'POST') {
      checkAdmin(body.password);
      const match = String(body.url || '').match(
        /open\.spotify\.com\/(track|album|playlist)\/([a-zA-Z0-9]+)/
      );
      if (!match) throw new Error('Invalid Spotify link.');
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      await sb('kv_store', {
        method: 'POST',
        body: JSON.stringify({
          key: `track:${id}`,
          value: {
            id,
            title: String(body.title || 'Spotify Track').trim(),
            kind: match.at(1),
            spotifyId: match.at(2),
            spotifyUrl: body.url,
            createdAt: new Date().toISOString(),
          },
        }),
      });
      return res.json({ ok: true });
    }

    if (cleanPath.startsWith('/api/music/') && httpMethod === 'DELETE') {
      checkAdmin(body.password);
      const id = cleanPath.replace('/api/music/', '');
      await sb(`kv_store?key=eq.track:${encodeURIComponent(id)}`, { method: 'DELETE' });
      return res.json({ ok: true });
    }

    // 5. YouTube Movies & Audio Files
    if (cleanPath === '/api/movies' && httpMethod === 'GET') {
      const rows = await sb('kv_store?key=like.movie:*');
      const items = rows
        .map((r: any) => r.value)
        .sort((a: any, b: any) => b.createdAt.localeCompare(a.createdAt));
      return res.json({ items, movies: items });
    }

    if (cleanPath === '/api/movies' && httpMethod === 'POST') {
      checkAdmin(body.password);
      const rawUrl = String(body.url || '').trim();
      const isDirectAudio = /\.(mp3|m4a|wav|ogg)(\?.*)?$/i.test(rawUrl) || rawUrl.startsWith('/');
      const match = rawUrl.match(
        /(?:v=|youtu\.be\/|embed\/|shorts\/)([a-zA-Z0-9_-]{11})/
      );
      if (!isDirectAudio && !match) throw new Error('Invalid YouTube or Audio link.');
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      await sb('kv_store', {
        method: 'POST',
        body: JSON.stringify({
          key: `movie:${id}`,
          value: {
            id,
            title: String(body.title || (isDirectAudio ? 'Audio Clip' : 'YouTube Movie')).trim(),
            youtubeId: match ? match.at(1) : '',
            youtubeUrl: rawUrl,
            audioOnly: isDirectAudio ? true : Boolean(body.audioOnly),
            isDirectAudio,
            createdAt: new Date().toISOString(),
          },
        }),
      });
      return res.json({ ok: true });
    }

    if (cleanPath.startsWith('/api/movies/') && httpMethod === 'DELETE') {
      checkAdmin(body.password);
      const id = cleanPath.replace('/api/movies/', '');
      await sb(`kv_store?key=eq.movie:${encodeURIComponent(id)}`, { method: 'DELETE' });
      return res.json({ ok: true });
    }

    // 3 Shots answers (one record per attempt, updated after each pick)
    if (cleanPath === '/api/quiz' && httpMethod === 'POST') {
      const id = String(body.id || '');
      if (!/^[a-z0-9-]{8,40}$/.test(id)) throw new Error('Invalid attempt.');
      const answers = (Array.isArray(body.answers) ? body.answers : [])
        .slice(0, 3)
        .map((a: any) => String(a).slice(0, 5));
      await sb('kv_store', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
        body: JSON.stringify({
          key: `quiz:${id}`,
          value: { id, answers, updatedAt: new Date().toISOString() },
        }),
      });
      return res.json({ ok: true });
    }

    if (cleanPath.startsWith('/api/quiz/') && httpMethod === 'DELETE') {
      checkAdmin(body.password);
      const id = cleanPath.replace('/api/quiz/', '');
      await sb(`kv_store?key=eq.quiz:${encodeURIComponent(id)}`, { method: 'DELETE' });
      return res.json({ ok: true });
    }

    // 6. Admin Dashboard
    if (cleanPath === '/api/admin' || cleanPath === '/api/admin-notes') {
      checkAdmin(body.password);
      const rows = await sb('kv_store');
      const notes = rows
        .filter((r: any) => r.key.startsWith('note:'))
        .map((r: any) => r.value)
        .sort((a: any, b: any) => b.createdAt.localeCompare(a.createdAt));
      const sessions = rows
        .filter((r: any) => r.key.startsWith('chat:'))
        .map((r: any) => r.value)
        .sort((a: any, b: any) => b.updatedAt.localeCompare(a.updatedAt));
      const visits = rows
        .filter((r: any) => r.key.startsWith('visit:'))
        .map((r: any) => r.value)
        .sort((a: any, b: any) => b.startedAt.localeCompare(a.startedAt));
      const tracks = rows
        .filter((r: any) => r.key.startsWith('track:'))
        .map((r: any) => r.value)
        .sort((a: any, b: any) => b.createdAt.localeCompare(a.createdAt));
      const movies = rows
        .filter((r: any) => r.key.startsWith('movie:'))
        .map((r: any) => r.value)
        .sort((a: any, b: any) => b.createdAt.localeCompare(a.createdAt));
      const quiz = rows
        .filter((r: any) => r.key.startsWith('quiz:'))
        .map((r: any) => r.value)
        .sort((a: any, b: any) => b.updatedAt.localeCompare(a.updatedAt));
      return res.json({ notes, sessions, visits, tracks, movies, quiz });
    }

    // 7. Secret Wall (Shared Public Wall via Supabase kv_store)
    if (cleanPath === '/api/wall' && httpMethod === 'GET') {
      const rows = await sb('kv_store?key=like.wall:*');
      const posts = rows
        .map((r: any) => r.value)
        .sort((a: any, b: any) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
      return res.json({ posts });
    }

    if (cleanPath === '/api/wall' && httpMethod === 'POST') {
      const message = String(body.message || '').trim().slice(0, 280);
      if (!message) throw new Error('Write something first.');
      const alias = String(body.alias || 'Anonymous').trim().slice(0, 36) || 'Anonymous';
      const allowedTags = ['Confession', '3AM Thought', 'Random Fact', 'For Farhan'];
      const rawTag = String(body.tag || '').trim();
      const tag = allowedTags.includes(rawTag) ? rawTag : '3AM Thought';
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

      // Vercel adds the visitor's country; the time zone comes from the browser.
      const countryHeader = String(req.headers['x-vercel-ip-country'] || '');
      const country = /^[A-Z]{2}$/.test(countryHeader) ? countryHeader : '';
      const rawZone = String(body.timeZone || '');
      const timeZone = /^[A-Za-z0-9_+\-\/]{1,64}$/.test(rawZone) ? rawZone : '';

      const post = {
        id,
        alias,
        tag,
        message,
        country,
        timeZone,
        likes: 0,
        createdAt: new Date().toISOString(),
      };

      await sb('kv_store', {
        method: 'POST',
        body: JSON.stringify({
          key: `wall:${id}`,
          value: post,
        }),
      });

      const rows = await sb('kv_store?key=like.wall:*');
      const posts = rows
        .map((r: any) => r.value)
        .sort((a: any, b: any) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
      return res.json({ ok: true, post, posts });
    }

    if (cleanPath === '/api/wall' && httpMethod === 'PATCH') {
      const id = String(body.id || '').trim();
      if (!id) throw new Error('Post ID is required.');
      const rows = await sb(`kv_store?key=eq.wall:${encodeURIComponent(id)}`);
      if (rows.length > 0 && rows[0]?.value) {
        const current = rows[0].value;
        const updatedValue = {
          ...current,
          likes: Math.min(9999, Number(current.likes || 0) + 1),
        };
        await sb('kv_store', {
          method: 'POST',
          headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
          body: JSON.stringify({
            key: `wall:${id}`,
            value: updatedValue,
          }),
        });
      }
      const allRows = await sb('kv_store?key=like.wall:*');
      const posts = allRows
        .map((r: any) => r.value)
        .sort((a: any, b: any) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
      return res.json({ ok: true, posts });
    }

    if (cleanPath.startsWith('/api/wall/') && httpMethod === 'DELETE') {
      checkAdmin(body.password);
      const id = cleanPath.replace('/api/wall/', '');
      await sb(`kv_store?key=eq.wall:${encodeURIComponent(id)}`, { method: 'DELETE' });
      return res.json({ ok: true });
    }

    return res.status(404).json({ error: `Route ${cleanPath} not found` });
  } catch (err: any) {
    console.error('BACKEND ERROR:', err.message);
    return res.status(400).json({ error: err.message || 'Server error' });
  }
}
