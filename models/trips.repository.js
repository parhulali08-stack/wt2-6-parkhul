import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_FILE = path.resolve(__dirname, '..', 'data', 'trips.json');

export class TripsRepository {
  async findAll() {
    const raw = await fs.readFile(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  }

  async findById(id) {
    const items = await this.findAll();
    return items.find((item) => item.id === id) ?? null;
  }

  async create(item) {
    const items = await this.findAll();
    items.push(item);
    await this.saveAll(items);
    return item;
  }

  async update(id, patch) {
    const items = await this.findAll();
    const index = items.findIndex((item) => item.id === id);
    if (index === -1) return null;
    items[index] = { ...items[index], ...patch };
    await this.saveAll(items);
    return items[index];
  }

  async remove(id) {
    const items = await this.findAll();
    const index = items.findIndex((item) => item.id === id);
    if (index === -1) return false;
    items.splice(index, 1);
    await this.saveAll(items);
    return true;
  }

  async saveAll(items) {
    await fs.writeFile(DATA_FILE, `${JSON.stringify(items, null, 2)}\n`, 'utf8');
  }
}

export const tripsRepository = new TripsRepository();
