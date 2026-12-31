// @ts-nocheck
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { timingSafeEqual } from 'node:crypto';

const port = Number(process.env.PORT || 4173);
const apiKey = process.env.GEMINI_API_KEY;
const appPassword = process.env.APP_PASSWORD;
const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
const indexPath = resolve('outputs/index.html');

const schema = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    summary: { type: 'string' },
    assumptions: { type: 'array', items: { type: 'string' } },
    steps: { type: 'array', items: { type: 'string' } }
  },
  required: ['title', 'summary', 'assumptions', 'steps'],
  additionalProperties: false
};

function isAuthorized(req) {
  if (!appPassword) return true;
  const header = req.headers.authorization || '';
  const match = header.match(/^Basic\s+(.+)$/i);
  if (!match) return false;
  let credentials;
  try { credentials = Buffer.from(match[1], 'base64').toString('utf8'); } catch { return false; }
  const separator = credentials.indexOf(':');
  if (separator < 0) return false;
  const submitted = Buffer.from(credentials.slice(separator + 1));
  const expected = Buffer.from(appPassword);
  return submitted.length === expected.length && timingSafeEqual(submitted, expected);
}

function send(res, status, body, type = 'application/json; charset=utf-8') {
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(type.startsWith('application/json') ? JSON.stringify(body) : body);
}

async function readJson(req) {
  let body = '';
  for await (const chunk of req) {
    body += chunk;
    if (body.length > 12_000) throw new Error('Request is too long.');
  }
  return JSON.parse(body || '{}');
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  if (url.pathname !== '/api/status' && !isAuthorized(req)) {
    res.writeHead(401, { 'WWW-Authenticate': 'Basic realm=\"Little by Little\", charset=\"UTF-8\"', 'Cache-Control': 'no-store' });
    return res.end('Sign in to open Little by Little.');
  }
  if (req.method === 'GET' && url.pathname === '/api/status') {
    return send(res, 200, { ready: Boolean(apiKey), model: apiKey ? model : null });
  }
  if (req.method === 'POST' && url.pathname === '/api/plan') {
    if (!apiKey) return send(res, 503, { error: 'Add GEMINI_API_KEY to the server environment to enable AI planning.' });
    try {
      const { problem, area, language } = await readJson(req);
      if (typeof problem !== 'string' || !problem.trim()) return send(res, 400, { error: 'Describe the problem or goal first.' });
      if (problem.length > 8_000) return send(res, 413, { error: 'Please keep the description under 8,000 characters.' });
      const areaNames = {
        housework: 'Housework and home', learning: 'Self-learning', chaos: 'Life admin and unexpected tasks',
        work: 'Work', loved: 'Partner, family, and relationships'
      };
      const instructions = `You are a calm, practical life-organization assistant. Turn the user's described problem into a useful whole-task outline in the order it should be done. Adapt the number of steps to the actual complexity; do not force a fixed count or make filler steps. Include preparation, dependencies, decisions, and follow-up only when relevant. Each step should be concrete, clearly worded, and small enough to act on. Start with the most useful first action. Do not assign dates, times, timers, streaks, or pressure. Do not assume the user wants to complete everything at once. If important details are missing, state a small number of assumptions in the assumptions field rather than inventing facts. Write in language ${JSON.stringify(language || 'en')}. The selected life area is ${JSON.stringify(areaNames[area] || area || 'general life')}.`;
      const geminiSchema = { type: 'OBJECT', properties: { title: { type: 'STRING' }, summary: { type: 'STRING' }, assumptions: { type: 'ARRAY', items: { type: 'STRING' } }, steps: { type: 'ARRAY', items: { type: 'STRING' } } }, required: ['title', 'summary', 'assumptions', 'steps'] };
      const upstream = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: 'POST',
        headers: { 'x-goog-api-key': apiKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: instructions + ' Return only JSON matching the requested response schema.' }] },
          contents: [{ role: 'user', parts: [{ text: problem.trim() }] }],
          generationConfig: { responseMimeType: 'application/json', responseSchema: geminiSchema }
        }),
        signal: AbortSignal.timeout(60_000)
      });
      const payload = await upstream.json().catch(() => ({}));
      if (!upstream.ok) {
        console.error('Gemini request failed with status', upstream.status);
        return send(res, 502, { error: 'Gemini could not create an outline. Check the Gemini API key and model settings.' });
      }
      const outputText = payload.candidates?.[0]?.content?.parts?.map(part => part.text || '').join('');
      if (!outputText) return send(res, 502, { error: 'Gemini returned no outline. Please try again.' });
      let plan;
      try { plan = JSON.parse(outputText); }
      catch { return send(res, 502, { error: 'Gemini returned an unreadable outline. Please try again.' }); }
      if (!Array.isArray(plan.steps) || plan.steps.length === 0) return send(res, 502, { error: 'The AI service returned no actionable steps. Please add more detail and try again.' });
      return send(res, 200, plan);
    } catch (error) {
      if (error.name === 'TimeoutError') return send(res, 504, { error: 'The AI planner took too long. Please try again.' });
      return send(res, 400, { error: error.message || 'Could not read the request.' });
    }
  }
  if (req.method === 'GET' && (url.pathname === '/' || url.pathname === '/index.html')) {
    try { return send(res, 200, await readFile(indexPath, 'utf8'), 'text/html; charset=utf-8'); }
    catch { return send(res, 500, 'Could not find outputs/index.html', 'text/plain; charset=utf-8'); }
  }
  return send(res, 404, { error: 'Not found.' });
});

server.listen(port, '0.0.0.0', () => {
  console.log(`Little by Little is listening on port ${port} for devices on your local network.`);
  console.log(apiKey ? `AI planner enabled (${model}).` : 'AI planner needs GEMINI_API_KEY in the environment.');
});
