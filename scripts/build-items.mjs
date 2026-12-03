import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_FILE = path.join(ROOT, 'public', 'data', 'items.json');

async function fetchJson(url) {
  const res = await fetch(url, { headers: { 'User-Agent': 'haidou-helper/0.1' } });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  return res.json();
}

const versions = await fetchJson('https://ddragon.leagueoflegends.com/api/versions.json');
const version = versions[0];
const data = await fetchJson(`https://ddragon.leagueoflegends.com/cdn/${version}/data/zh_CN/item.json`);

const items = {};
for (const [id, item] of Object.entries(data.data)) {
  if (!item.gold?.purchasable) continue;
  const maps = item.maps || {};
  if (!maps['11'] && !maps['12'] && !maps['21'] && !maps['30']) continue;
  if (item.inStore === false) continue;
  items[id] = { name: item.name, total: item.gold?.total ?? 0 };
}

const payload = { version, generatedAt: new Date().toISOString(), source: 'Data Dragon zh_CN item.json', items };
fs.writeFileSync(OUT_FILE, JSON.stringify(payload), 'utf8');
console.log(`[items] version=${version} items=${Object.keys(items).length} bytes=${fs.statSync(OUT_FILE).size}`);
console.log('[items] sample:', items['123430'], items['6653'], items['2503']);
