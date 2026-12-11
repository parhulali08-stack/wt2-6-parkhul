import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { calculateRoadTrip } from './lib/calculator.js';
import {
  PayloadTooLargeError,
  parseQuery,
  readBody,
  sendHtml,
  sendJson,
} from './lib/http-utils.js';
import {
  CorruptedHistoryError,
  appendHistory,
  clearHistory,
  getHistory,
} from './lib/storage.js';
import { validateRoadTripInput } from './lib/validate.js';

const PORT = Number(process.env.PORT) || 3000;
const PUBLIC_DIR = path.resolve(process.cwd(), 'public');
const STUDENT_NAME = 'Parkhul Ali';
const STUDENT_ID = '253331';
const VARIANT_NUMBER = 6;
const DOMAIN_NAME = 'Travel Planner (Road-Trip Cost Calculator)';

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function renderFooter() {
  return `<footer class="site-footer">
    <p>${escapeHtml(STUDENT_NAME)} · Student ID: ${escapeHtml(STUDENT_ID)} · Variant ${VARIANT_NUMBER}: ${escapeHtml(DOMAIN_NAME)}</p>
  </footer>`;
}

function renderFormPage({ values = {}, errors = {}, statusCode = 200 }) {
  const v = {
    distance: values.distance ?? '',
    consumption: values.consumption ?? '',
    fuelPrice: values.fuelPrice ?? '',
    passengers: values.passengers ?? '1',
    tollCosts: values.tollCosts ?? '0',
  };

  const errorEntries = Object.entries(errors);
  const errorSummary =
    errorEntries.length > 0
      ? `<div class="alert alert-error" role="alert">
          <h2>Please fix the errors below:</h2>
          <ul>
            ${errorEntries.map(([field, msg]) => `<li><strong>${escapeHtml(field)}:</strong> ${escapeHtml(msg)}</li>`).join('')}
          </ul>
        </div>`
      : '';

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Road-Trip Cost Calculator — Variant 6</title>
  <link rel="stylesheet" href="/style.css" />
</head>
<body>
  <main class="container">
    <header class="page-header">
      <p class="badge">Variant 6 · Travel Planner</p>
      <h1>Road-Trip Cost Calculator</h1>
      <p class="subtitle">Calculate fuel needed, one-way cost, cost per passenger, and round-trip cost.</p>
      <nav class="nav-links">
        <a href="/">Calculator</a>
        <a href="/about">About</a>
        <a href="/api/history">API History</a>
      </nav>
    </header>

    ${errorSummary}

    <form class="card calc-form" method="POST" action="/calculate" novalidate>
      <div class="field">
        <label for="distance">Distance (km)</label>
        <input
          id="distance"
          name="distance"
          type="number"
          step="any"
          min="0.1"
          max="100000"
          required
          value="${escapeHtml(v.distance)}"
        />
        ${errors.distance ? `<p class="field-error">${escapeHtml(errors.distance)}</p>` : ''}
      </div>

      <div class="field">
        <label for="consumption">Fuel consumption (L / 100 km)</label>
        <input
          id="consumption"
          name="consumption"
          type="number"
          step="any"
          min="0.1"
          max="200"
          required
          value="${escapeHtml(v.consumption)}"
        />
        ${errors.consumption ? `<p class="field-error">${escapeHtml(errors.consumption)}</p>` : ''}
      </div>

      <div class="field">
        <label for="fuelPrice">Fuel price (KZT / L)</label>
        <input
          id="fuelPrice"
          name="fuelPrice"
          type="number"
          step="any"
          min="1"
          max="10000"
          required
          value="${escapeHtml(v.fuelPrice)}"
        />
        ${errors.fuelPrice ? `<p class="field-error">${escapeHtml(errors.fuelPrice)}</p>` : ''}
      </div>

      <div class="field">
        <label for="passengers">Passengers</label>
        <input
          id="passengers"
          name="passengers"
          type="number"
          step="1"
          min="1"
          max="100"
          required
          value="${escapeHtml(v.passengers)}"
        />
        ${errors.passengers ? `<p class="field-error">${escapeHtml(errors.passengers)}</p>` : ''}
      </div>

      <div class="field">
        <label for="tollCosts">Toll costs (KZT, optional)</label>
        <input
          id="tollCosts"
          name="tollCosts"
          type="number"
          step="any"
          min="0"
          max="1000000"
          value="${escapeHtml(v.tollCosts)}"
        />
        ${errors.tollCosts ? `<p class="field-error">${escapeHtml(errors.tollCosts)}</p>` : ''}
      </div>

      <button type="submit" class="btn-primary">Calculate Trip Cost</button>
    </form>

    ${renderFooter()}
  </main>
</body>
</html>`;

  return { statusCode, html };
}

function getTripTier(totalCost) {
  if (totalCost < 15000) {
    return { label: 'Budget trip', badgeClass: 'tier-budget' };
  }
  if (totalCost < 60000) {
    return { label: 'Standard trip', badgeClass: 'tier-standard' };
  }
  return { label: 'High-cost trip', badgeClass: 'tier-high' };
}

function renderResultPage({ input, result, recentHistory }) {
  const tier = getTripTier(result.totalCost);

  const historyItemsHtml =
    recentHistory.length === 0
      ? '<p class="muted">No saved calculations yet.</p>'
      : `<ul class="history-list">
          ${recentHistory
            .map(
              (item) => `<li>
                <span class="history-main">${escapeHtml(item.input.distance)} km · ${escapeHtml(item.input.passengers)} pax → <strong>${escapeHtml(item.result.totalCost)} KZT</strong></span>
                <span class="history-meta">${escapeHtml(item.createdAt)}</span>
              </li>`
            )
            .join('')}
        </ul>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Trip Cost Result — Variant 6</title>
  <link rel="stylesheet" href="/style.css" />
</head>
<body>
  <main class="container">
    <header class="page-header">
      <p class="badge">Variant 6 · Calculation Result</p>
      <h1>Road-Trip Cost Summary</h1>
    </header>

    <section class="card">
      <div class="result-category">
        <span>Cost category:</span>
        <span class="category-pill ${tier.badgeClass}">${escapeHtml(tier.label)}</span>
      </div>

      <h2>Calculated Output</h2>
      <dl class="stats-grid">
        <div>
          <dt>Fuel needed</dt>
          <dd>${escapeHtml(result.fuelNeeded)} L</dd>
        </div>
        <div>
          <dt>Total cost (one-way)</dt>
          <dd>${escapeHtml(result.totalCost)} KZT</dd>
        </div>
        <div>
          <dt>Cost per passenger</dt>
          <dd>${escapeHtml(result.costPerPassenger)} KZT</dd>
        </div>
        <div>
          <dt>Round-trip cost</dt>
          <dd>${escapeHtml(result.roundTripCost)} KZT</dd>
        </div>
      </dl>

      <h3>Submitted Input</h3>
      <ul class="input-summary">
        <li><strong>Distance:</strong> ${escapeHtml(input.distance)} km</li>
        <li><strong>Consumption:</strong> ${escapeHtml(input.consumption)} L/100 km</li>
        <li><strong>Fuel price:</strong> ${escapeHtml(input.fuelPrice)} KZT/L</li>
        <li><strong>Passengers:</strong> ${escapeHtml(input.passengers)}</li>
        <li><strong>Toll costs:</strong> ${escapeHtml(input.tollCosts)} KZT</li>
      </ul>

      <div class="actions">
        <a href="/" class="btn-primary">Calculate again</a>
        <a href="#recent-history" class="btn-secondary">Last 10 calculations</a>
      </div>
    </section>

    <section id="recent-history" class="card">
      <h2>Last 10 Calculations</h2>
      ${historyItemsHtml}
    </section>

    ${renderFooter()}
  </main>
</body>
</html>`;
}

function renderAboutPage() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>About — Variant 6</title>
  <link rel="stylesheet" href="/style.css" />
</head>
<body>
  <main class="container">
    <header class="page-header">
      <p class="badge">Assignment 1 · About</p>
      <h1>${escapeHtml(STUDENT_NAME)}</h1>
      <p class="subtitle">Student ID: <strong>${escapeHtml(STUDENT_ID)}</strong></p>
      <nav class="nav-links">
        <a href="/">Calculator</a>
        <a href="/about">About</a>
        <a href="/api/history">API History</a>
      </nav>
    </header>

    <section class="card">
      <h2>Variant Information</h2>
      <p><strong>Variant Number:</strong> ${VARIANT_NUMBER}</p>
      <p><strong>Domain:</strong> ${escapeHtml(DOMAIN_NAME)}</p>
      <p><strong>Runtime:</strong> Plain Node.js (<code>node:http</code>), no external runtime dependencies.</p>
    </section>

    ${renderFooter()}
  </main>
</body>
</html>`;
}

function renderErrorHtml(statusCode, title, message) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${statusCode} — ${escapeHtml(title)}</title>
  <link rel="stylesheet" href="/style.css" />
</head>
<body>
  <main class="container">
    <section class="card">
      <p class="badge">HTTP ${statusCode}</p>
      <h1>${escapeHtml(title)}</h1>
      <p>${escapeHtml(message)}</p>
      <div class="actions">
        <a href="/" class="btn-primary">Back to Calculator</a>
      </div>
    </section>
    ${renderFooter()}
  </main>
</body>
</html>`;
}

function methodNotAllowed(res, pathname, allowedMethods) {
  const allowHeader = allowedMethods.join(', ');
  if (pathname.startsWith('/api/')) {
    return sendJson(
      res,
      405,
      {
        error: 'MethodNotAllowed',
        message: `Method not allowed for ${pathname}`,
      },
      { Allow: allowHeader }
    );
  }
  return sendHtml(
    res,
    405,
    renderErrorHtml(405, 'Method Not Allowed', `Allowed methods: ${allowHeader}`),
    { Allow: allowHeader }
  );
}

function notFound(res, pathname) {
  if (pathname.startsWith('/api/')) {
    return sendJson(res, 404, {
      error: 'NotFound',
      message: `Route ${pathname} not found`,
    });
  }
  return sendHtml(
    res,
    404,
    renderErrorHtml(404, 'Page Not Found', `The requested path "${pathname}" does not exist.`)
  );
}

async function handleRequest(req, res) {
  const startNs = process.hrtime.bigint();
  const method = (req.method || 'GET').toUpperCase();
  const urlObj = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const pathname = urlObj.pathname;

  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - startNs) / 1e6;
    console.log(
      `${new Date().toISOString()} ${method} ${pathname} ${res.statusCode} ${durationMs.toFixed(1)}ms`
    );
  });

  try {
    if (pathname === '/') {
      if (method !== 'GET') return methodNotAllowed(res, pathname, ['GET']);
      const page = renderFormPage({ statusCode: 200 });
      return sendHtml(res, page.statusCode, page.html);
    }

    if (pathname === '/style.css') {
      if (method !== 'GET') return methodNotAllowed(res, pathname, ['GET']);
      const cssPath = path.join(PUBLIC_DIR, 'style.css');
      const cssContent = await fs.readFile(cssPath, 'utf8');
      res.writeHead(200, { 'Content-Type': 'text/css; charset=utf-8' });
      return res.end(cssContent);
    }

    if (pathname === '/about') {
      if (method !== 'GET') return methodNotAllowed(res, pathname, ['GET']);
      return sendHtml(res, 200, renderAboutPage());
    }

    if (pathname === '/calculate') {
      if (method !== 'POST') return methodNotAllowed(res, pathname, ['POST']);

      const bodyData = await readBody(req);
      const validation = validateRoadTripInput(bodyData);

      if (!validation.ok) {
        const page = renderFormPage({
          values: validation.values,
          errors: validation.errors,
          statusCode: 400,
        });
        return sendHtml(res, page.statusCode, page.html);
      }

      const result = calculateRoadTrip(validation.values);
      await appendHistory({ input: validation.values, result });
      const recentHistory = await getHistory(10);

      return sendHtml(
        res,
        200,
        renderResultPage({
          input: validation.values,
          result,
          recentHistory,
        })
      );
    }

    if (pathname === '/api/calculate') {
      if (method !== 'GET') return methodNotAllowed(res, pathname, ['GET']);

      const queryData = parseQuery(urlObj);
      const validation = validateRoadTripInput(queryData);

      if (!validation.ok) {
        return sendJson(res, 400, {
          error: 'ValidationError',
          details: validation.errors,
        });
      }

      const result = calculateRoadTrip(validation.values);
      const saved = await appendHistory({ input: validation.values, result });

      return sendJson(res, 200, {
        input: validation.values,
        result,
        calculatedAt: saved.createdAt,
      });
    }

    if (pathname === '/api/history') {
      if (method === 'GET') {
        const rawLimit = urlObj.searchParams.get('limit');
        let limit = 20;

        if (rawLimit !== null) {
          const trimmed = rawLimit.trim();
          if (trimmed === '' || !/^\d+$/.test(trimmed)) {
            return sendJson(res, 400, {
              error: 'ValidationError',
              details: { limit: 'Limit must be an integer between 1 and 100' },
            });
          }
          limit = Number(trimmed);
          if (limit < 1 || limit > 100) {
            return sendJson(res, 400, {
              error: 'ValidationError',
              details: { limit: 'Limit must be between 1 and 100' },
            });
          }
        }

        const items = await getHistory(limit);
        return sendJson(res, 200, items);
      }

      if (method === 'DELETE') {
        await clearHistory();
        res.writeHead(204);
        return res.end();
      }

      return methodNotAllowed(res, pathname, ['GET', 'DELETE']);
    }

    return notFound(res, pathname);
  } catch (err) {
    console.error('Unhandled request error:', err);
    if (res.headersSent || res.writableEnded) {
      return;
    }

    if (err instanceof PayloadTooLargeError || err?.statusCode === 413) {
      if (pathname.startsWith('/api/')) {
        return sendJson(res, 413, {
          error: 'PayloadTooLarge',
          message: 'Request body exceeds 10 KB',
        });
      }
      return sendHtml(
        res,
        413,
        renderErrorHtml(413, 'Payload Too Large', 'Request body exceeds the 10 KB limit.')
      );
    }

    if (pathname.startsWith('/api/')) {
      return sendJson(res, 500, {
        error: 'InternalServerError',
        message: 'Internal server error',
      });
    }

    return sendHtml(
      res,
      500,
      renderErrorHtml(500, 'Internal Server Error', 'An unexpected server error occurred.')
    );
  }
}

const server = http.createServer((req, res) => {
  void handleRequest(req, res);
});

server.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT} (Variant ${VARIANT_NUMBER})`);
});