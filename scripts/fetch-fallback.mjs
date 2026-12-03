import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'public', 'data', 'opgg-tiers-fallback.json');
const URL = 'https://lol-api-champion.op.gg/api/contents/tiers?type=aram_mayhem&hl=zh_CN';

const names = JSON.parse(fs.readFileSync(path.join(ROOT, 'public', 'data', 'names.json'), 'utf8'));

const res = await fetch(URL, {
  headers: {
    Accept: 'application/json',
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36',
  },
});
if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}`);
const json = await res.json();
const data = json.data;
if (!Array.isArray(data) || data.length < 100) {
  throw new Error(`unexpected tiers payload: ${data?.length}`);
}

const payload = {
  generatedAt: new Date().toISOString(),
  patch: names.patch,
  source: 'OP.GG /api/contents/tiers?type=aram_mayhem',
  data,
};
fs.writeFileSync(OUT, JSON.stringify(payload), 'utf8');
console.log(`[fallback] ${data.length} tiers, patch ${names.patch}, ${fs.statSync(OUT).size} bytes`);
