// Reads AI agent usage from T3 Code and writes usage.json.
// Tokens come from the same scan T3 Code's own usage page shows (its usage cache); the thread count comes from
// T3 Code's thread records. Totals only: no thread names, prompts, file paths or project names leave a machine.
// Window: USAGE_FROM (default: the first of this month) to now, in India time. `npm run usage`, then `npm run build`.
// Work on other machines: `node usage.mjs --part > part.json` there, then `npm run usage -- part.json` here.
import { DatabaseSync } from "node:sqlite";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { readFile, readdir, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

const userdata = process.env.T3_USERDATA ?? path.join(os.homedir(), ".t3/userdata");
const TZ = "Asia/Kolkata";
const day = (ms) => new Date(ms).toLocaleDateString("en-CA", { timeZone: TZ });
const from = process.env.USAGE_FROM ?? `${day(Date.now()).slice(0, 7)}-01`;
const start = Date.parse(`${from}T00:00:00+05:30`);

// This machine's records: [time, provider, model, hashed session, uncached, cached, cache writes, output, hashed request].
async function own() {
  // The cache is versioned in its file name (usage-scan-cache-v23.json); take the newest version. Newer scans sit
  // beside it in ".changes", in the same layout: a file listed there replaces the same file in the main cache.
  const caches = (await readdir(userdata)).filter((f) => /^usage-scan-cache-v\d+\.json$/.test(f))
    .sort((a, b) => Number(b.match(/\d+/)[0]) - Number(a.match(/\d+/)[0]));
  if (!caches.length) throw new Error(`No T3 Code usage cache in ${userdata}. Open T3 Code's usage page once to create it.`);
  const main = path.join(userdata, caches[0]);
  const read = async (file) => JSON.parse(await readFile(file, "utf8"));
  const base = await read(main);
  const newer = existsSync(`${main}.changes`) ? await read(`${main}.changes`) : null;
  const changes = newer?.baseId === base.baseId ? newer : null;
  const files = new Map();
  for (const cache of [base, changes]) if (cache) for (const [name, file] of Object.entries(cache.files)) files.set(name, { file, cache });

  const hash = (value) => createHash("sha256").update(String(value)).digest("hex").slice(0, 16);
  const records = [];
  for (const { file, cache } of files.values()) for (const r of file.r) {
    const [at, model, session, uncached, cached, cacheWrites, output] = r;
    if (at < start) continue;
    records.push([at, file.p, cache.models[model] ?? "", hash(`${file.p}:${cache.sessions?.[session] ?? session}`), uncached, cached, cacheWrites, output, r[8] ? hash(`${file.p}:${r[8]}`) : ""]);
  }
  const db = new DatabaseSync(path.join(userdata, "statev2.sqlite"), { readOnly: true });
  const threads = db.prepare(`select count(*) n from orchestration_v2_projection_threads where created_at >= ? and deleted_at is null`)
    .get(new Date(start).toISOString()).n;
  return { from, threads, records };
}

const args = process.argv.slice(2);
const mine = await own();
if (args.includes("--part")) {
  process.stdout.write(JSON.stringify(mine));
} else {
  const parts = [mine];
  for (const file of args) parts.push(JSON.parse(await readFile(file, "utf8")));
  if (parts.some((part) => part.from !== from)) throw new Error(`Every part must start on ${from}. Set the same USAGE_FROM on each machine.`);

  const NAMES = { claude: "Claude Code (Anthropic)", codex: "Codex (OpenAI)" };
  const blank = () => ({ processed: 0, cached: 0, uncached: 0, cacheWrites: 0, output: 0, sessions: new Set() });
  const total = blank(), providers = {}, models = {}, days = {};
  const seen = new Set();
  let last = 0;
  for (const [at, provider, model, session, uncached, cached, cacheWrites, output, id] of parts.flatMap((part) => part.records)) {
    if (id) { if (seen.has(id)) continue; seen.add(id); }
    const add = (a) => {
      a.uncached += uncached; a.cached += cached; a.cacheWrites += cacheWrites; a.output += output;
      a.processed += uncached + cached + cacheWrites + output; a.sessions.add(session);
    };
    add(total); add(providers[NAMES[provider] ?? "Other"] ??= blank()); add(days[day(at)] ??= blank());
    if (model) add(models[model] ??= blank());
    last = Math.max(last, at);
  }
  if (!total.processed) throw new Error("No usage found in the window: the cache layout may have changed.");

  const threads = parts.reduce((sum, part) => sum + part.threads, 0);
  const plain = (a) => ({ ...a, sessions: a.sessions.size });
  const map = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, plain(v)]));
  const out = {
    generatedAt: day(Date.now()), from, to: day(last), machines: parts.length, threads, total: plain(total), providers: map(providers), models: map(models),
    days: Object.keys(days).sort().map((d) => ({ day: d, ...plain(days[d]) })),
  };
  await writeFile(new URL("../usage.json", import.meta.url), JSON.stringify(out, null, 1));
  console.log(`usage.json: ${out.from} to ${out.to}, ${parts.length} machines, ${threads} threads, ${out.total.sessions} sessions, ${(total.processed / 1e9).toFixed(2)}B tokens processed, ${(total.output / 1e6).toFixed(1)}M output`);
}
