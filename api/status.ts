export default function handler(_req: any, res: any) {
  const key = process.env.GEMINI_API_KEY;
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({ ready: Boolean(key), model: key ? (process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite') : null });
}
