import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const HISTORY_FILE = path.join(DATA_DIR, 'history.json');

export class CorruptedHistoryError extends Error {
  constructor(message = 'History file is corrupted', cause) {
    super(message);
    this.name = 'CorruptedHistoryError';
    this.statusCode = 500;
    this.cause = cause;
  }
}

let writeQueue = Promise.resolve();

function enqueueWrite(task) {
  const next = writeQueue.then(task, task);
  writeQueue = next.catch(() => {});
  return next;
}

async function readHistoryFile() {
  try {
    const raw = await fs.readFile(HISTORY_FILE, 'utf8');
    const trimmed = raw.trim();
    if (!trimmed) {
      return [];
    }

    const parsed = JSON.parse(trimmed);
    if (!Array.isArray(parsed)) {
      throw new CorruptedHistoryError('History data must be an array');
    }

    return parsed;
  } catch (err) {
    if (err && err.code === 'ENOENT') {
      return [];
    }
    if (err instanceof CorruptedHistoryError) {
      throw err;
    }
    throw new CorruptedHistoryError('Failed to parse history.json', err);
  }
}

export async function getHistory(limit = 20) {
  const items = await readHistoryFile();
  const sortedNewestFirst = [...items].reverse();
  return sortedNewestFirst.slice(0, limit);
}

export async function appendHistory({ input, result }) {
  return enqueueWrite(async () => {
    const items = await readHistoryFile();
    const record = {
      id: randomUUID(),
      input,
      result,
      createdAt: new Date().toISOString(),
    };

    items.push(record);

    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(HISTORY_FILE, `${JSON.stringify(items, null, 2)}\n`, 'utf8');

    return record;
  });
}

export async function clearHistory() {
  return enqueueWrite(async () => {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(HISTORY_FILE, '[]\n', 'utf8');
  });
}