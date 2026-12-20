import type { IncomingMessage, ServerResponse } from 'node:http';

function sendJson(res: ServerResponse, status: number, payload: Record<string, unknown>) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

export function handleHealthRequest(_req: IncomingMessage, res: ServerResponse) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  sendJson(res, 200, {
    ok: true,
    aiConfigured: Boolean(apiKey && apiKey.length > 0),
  });
}

export default function handler(req: IncomingMessage, res: ServerResponse) {
  handleHealthRequest(req, res);
}
