import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const NAMES_FILE = path.join(ROOT, 'public', 'data', 'names.json');
const OUT_FILE = path.join(ROOT, 'public', 'data', 'spells.json');
const LIMIT = Number(process.argv.find((a) => a.startsWith('--limit='))?.split('=')[1] || 0);

const names = JSON.parse(fs.readFileSync(NAMES_FILE, 'utf8'));
const champions = names.champions.slice(0, LIMIT > 0 ? LIMIT : undefined);

const out = fs.existsSync(OUT_FILE)
  ? JSON.parse(fs.readFileSync(OUT_FILE, 'utf8'))
  : { version: names.version, generatedAt: null, source: 'OP.GG build RSC', spells: {} };

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchRsc(slug) {
  const url = `https://op.gg/zh-cn/lol/modes/aram-mayhem/${slug}/build`;
  let lastErr;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36',
          RSC: '1',
        },
        signal: AbortSignal.timeout(30000),
      });
      if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
      return await res.text();
    } catch (err) {
      lastErr = err;
      await sleep(1500 * (attempt + 1));
    }
  }
  throw lastErr;
}

function extractPairs(rsc) {
  const re = /"spell_([01])",\{"metaId":(\d+),"metaType":"spell"/g;
  const pairs = [];
  let current = null;
  let m;
  while ((m = re.exec(rsc))) {
    const slot = Number(m[1]);
    const id = Number(m[2]);
    if (slot === 0) current = [id];
    else if (current) {
      current.push(id);
      const key = current.join(',');
      if (!pairs.some((p) => p.join(',') === key)) pairs.push(current);
      current = null;
    }
  }
  return pairs.slice(0, 3);
}

let done = 0;
let failed = 0;
for (const champ of champions) {
  if (out.spells[champ.id]?.length) {
    done++;
    continue;
  }
  try {
    const rsc = await fetchRsc(champ.slug);
    const pairs = extractPairs(rsc);
    if (pairs.length) out.spells[champ.id] = pairs;
    else failed++;
    done++;
    console.log(`[spells] ${done}/${champions.length} ${champ.slug} ${pairs.map((p) => p.join('+')).join(' / ') || 'NONE'}`);
  } catch (err) {
    failed++;
    done++;
    console.warn(`[spells] ${done}/${champions.length} ${champ.slug} FAILED: ${err.message}`);
  }
  out.generatedAt = new Date().toISOString();
  fs.writeFileSync(OUT_FILE, JSON.stringify(out), 'utf8');
  await sleep(1100);
}

console.log(`[spells] done=${done} failed=${failed} entries=${Object.keys(out.spells).length}`);
