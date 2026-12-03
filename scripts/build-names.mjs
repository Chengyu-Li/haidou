import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pinyin } from 'pinyin-pro';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ALIAS_FILE = path.join(ROOT, 'data', 'aliases.csv');
const OUT_FILE = path.join(ROOT, 'public', 'data', 'names.json');

function parseCsv(text) {
  const lines = text.replace(/^﻿/, '').split(/\r?\n/).filter(Boolean);
  const header = lines.shift().split(',').map((s) => s.trim());
  return lines.map((line) => {
    const cells = line.split(',').map((s) => s.trim());
    const row = {};
    header.forEach((key, i) => { row[key] = cells[i] ?? ''; });
    return row;
  });
}

function cleanLatin(s) {
  return s.toLowerCase().replace(/[^a-z]/g, '');
}

function pickPinyin(text) {
  if (!/[一-鿿]/.test(text)) {
    const latin = cleanLatin(text);
    return { full: latin, initials: latin };
  }
  const full = cleanLatin(pinyin(text, { toneType: 'none', type: 'array' }).join(''));
  const initials = cleanLatin(
    pinyin(text, { toneType: 'none', pattern: 'first', type: 'array' }).join(''),
  );
  return { full, initials };
}

async function fetchJson(url, retries = 3) {
  let lastErr;
  for (let i = 0; i < retries; i++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': 'haidou-helper/0.1' } });
      if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
      return await res.json();
    } catch (err) {
      lastErr = err;
      await new Promise((r) => setTimeout(r, 800 * (i + 1)));
    }
  }
  throw lastErr;
}

const aliases = fs.existsSync(ALIAS_FILE) ? parseCsv(fs.readFileSync(ALIAS_FILE, 'utf8')) : [];
const byChampion = new Map();
for (const row of aliases) {
  const id = Number(row.champion_id);
  if (!Number.isFinite(id)) continue;
  if (!byChampion.has(id)) byChampion.set(id, []);
  const text = row.alias;
  const py = pickPinyin(text);
  byChampion.get(id).push({
    text,
    kind: row.kind || 'nickname',
    weight: Number(row.weight) || 10,
    full: py.full,
    initials: py.initials,
  });
}

const versions = await fetchJson('https://ddragon.leagueoflegends.com/api/versions.json');
const version = versions[0];
const patch = version.split('.').slice(0, 2).join('.');
const ddragon = await fetchJson(
  `https://ddragon.leagueoflegends.com/cdn/${version}/data/zh_CN/champion.json`,
);

const champions = Object.values(ddragon.data)
  .map((c) => {
    const id = Number(c.key);
    const name = c.title; // zh_CN: title is the champion name（莉莉娅）
    const title = c.name; // zh_CN: name is the title（含羞蓓蕾）
    const py = pickPinyin(name);
    return {
      id,
      key: c.id,
      slug: c.id.toLowerCase(),
      name,
      title,
      full: py.full,
      initials: py.initials,
      aliases: byChampion.get(id) || [],
    };
  })
  .sort((a, b) => a.id - b.id);

const payload = {
  version,
  patch,
  generatedAt: new Date().toISOString(),
  source: 'Data Dragon zh_CN',
  champions,
};

fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
fs.writeFileSync(OUT_FILE, JSON.stringify(payload), 'utf8');

const withAliases = champions.filter((c) => c.aliases.length > 0).length;
const aliasCount = champions.reduce((n, c) => n + c.aliases.length, 0);
console.log(`[names] version=${version} patch=${patch}`);
console.log(`[names] champions=${champions.length} withAliases=${withAliases} aliases=${aliasCount}`);
console.log(`[names] wrote ${path.relative(ROOT, OUT_FILE)} (${fs.statSync(OUT_FILE).size} bytes)`);
console.log('[names] samples:');
for (const key of ['Lillia', 'Yasuo', 'DrMundo', 'AurelionSol', 'Renata']) {
  const c = champions.find((x) => x.key === key);
  if (c) console.log(`  ${c.id}\t${c.name}\t${c.title}\t${c.full}\t${c.initials}\t${c.aliases.length} aliases`);
}
