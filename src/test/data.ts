// The demo data straight from disk, for tests.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { HistoryFile, Load, MarketFile, PricesFile } from '../demo/rebuild';

const ROOT = join(__dirname, '..', '..', 'public', 'demo-data');
const cache = new Map<string, unknown>();
export function readData<T>(path: string): T {
  if (!cache.has(path)) cache.set(path, JSON.parse(readFileSync(join(ROOT, path), 'utf8')));
  return cache.get(path) as T;
}
export const loadData: Load = async <T>(path: string) => readData<T>(path);
export const market = () => readData<MarketFile>('market.json');
export const prices = () => readData<PricesFile>('prices.json');
export const history = (id: string) => readData<HistoryFile>(`students/${id}/history.json`);
