export class PayloadTooLargeError extends Error {
  constructor(message = 'Request body exceeds the 10 KB limit') {
    super(message);
    this.name = 'PayloadTooLargeError';
    this.statusCode = 413;
  }
}

export async function readBody(req, maxBytes = 10 * 1024) {
  const chunks = [];
  let totalBytes = 0;

  for await (const chunk of req) {
    const bufferChunk = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    totalBytes += bufferChunk.length;

    if (totalBytes > maxBytes) {
      req.destroy();
      throw new PayloadTooLargeError();
    }

    chunks.push(bufferChunk);
  }

  const rawText = Buffer.concat(chunks).toString('utf8');
  if (!rawText) {
    return {};
  }

  const contentType = String(req.headers['content-type'] || '').toLowerCase();

  if (contentType.includes('application/json')) {
    return JSON.parse(rawText);
  }

  const params = new URLSearchParams(rawText);
  const parsed = {};
  for (const [key, value] of params.entries()) {
    parsed[key] = value;
  }
  return parsed;
}

export function parseQuery(urlObj) {
  const query = {};
  for (const [key, value] of urlObj.searchParams.entries()) {
    query[key] = value;
  }
  return query;
}

export function sendHtml(res, statusCode, html, extraHeaders = {}) {
  res.writeHead(statusCode, {
    'Content-Type': 'text/html; charset=utf-8',
    ...extraHeaders,
  });
  res.end(html);
}

export function sendJson(res, statusCode, payload, extraHeaders = {}) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    ...extraHeaders,
  });
  res.end(JSON.stringify(payload, null, 2));
}