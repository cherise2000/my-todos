export default async function handler(req: any, res: any) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed.' });
  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(503).json({ error: 'Add GEMINI_API_KEY in Vercel settings.' });
  const { problem, area, language } = req.body || {};
  if (typeof problem !== 'string' || !problem.trim()) return res.status(400).json({ error: 'Describe the problem or goal first.' });
  if (problem.length > 8000) return res.status(413).json({ error: 'Please keep the description under 8,000 characters.' });
  const areas: Record<string, string> = { housework: 'Housework and home', learning: 'Self-learning', chaos: 'Life admin and unexpected tasks', work: 'Work', loved: 'Partner, family, and relationships' };
  const instructions = `You are a calm, practical life-organization assistant. Turn the user's problem into a useful task outline in a sensible order. Adapt the number of steps to complexity. Steps must be concrete and actionable. Start with the most useful first action. Do not assign dates, times, timers, or pressure. If details are missing, state assumptions rather than inventing facts. Respond in ${JSON.stringify(language || 'en')}. Life area: ${JSON.stringify(areas[area] || area || 'general life')}. Return JSON with title, summary, assumptions (array), and steps (array).`;
  try {
    const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
    const upstream = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, { method: 'POST', headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json' }, body: JSON.stringify({ systemInstruction: { parts: [{ text: instructions }] }, contents: [{ role: 'user', parts: [{ text: problem.trim() }] }], generationConfig: { responseMimeType: 'application/json', responseSchema: { type: 'OBJECT', properties: { title: { type: 'STRING' }, summary: { type: 'STRING' }, assumptions: { type: 'ARRAY', items: { type: 'STRING' } }, steps: { type: 'ARRAY', items: { type: 'STRING' } } }, required: ['title', 'summary', 'assumptions', 'steps'] } } }), signal: AbortSignal.timeout(60000) });
    const payload = await upstream.json().catch(() => ({}));
    if (!upstream.ok) { console.error('Gemini request failed', upstream.status, payload); return res.status(502).json({ error: 'Gemini could not create steps. Check the API key, model, and Vercel logs.' }); }
    const text = payload.candidates?.[0]?.content?.parts?.map((p: any) => p.text || '').join('');
    const plan = JSON.parse(text || '{}');
    if (!Array.isArray(plan.steps) || !plan.steps.length) return res.status(502).json({ error: 'Gemini returned no actionable steps.' });
    return res.status(200).json(plan);
  } catch (error: any) { console.error('Gemini planner error', error); return res.status(502).json({ error: 'Gemini request failed. Check Vercel function logs.' }); }
}
