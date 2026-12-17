#!/usr/bin/env node
/**
 * Ounda — find out what is eating your disk, then clear it.
 * Zero dependencies. Runs a local-only web dashboard (127.0.0.1) on your machine.
 *
 *   node server.js [--root <folder>] [--port 4577] [--no-open]
 */
'use strict';
process.env.UV_THREADPOOL_SIZE = process.env.UV_THREADPOOL_SIZE || '24';

const http = require('http');
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const { execFile, spawn } = require('child_process');

const PLATFORM = process.platform;
const WIN = PLATFORM === 'win32';
const MAC = PLATFORM === 'darwin';
const HOME = os.homedir();
const APP_DIR = __dirname;
const STATIC_DIR = path.join(APP_DIR, 'out');
const TOKEN = crypto.randomBytes(18).toString('hex');
const MB = 1024 * 1024;

const argv = process.argv.slice(2);
function arg(name, def) {
  const i = argv.indexOf('--' + name);
  if (i < 0) return def;
  const v = argv[i + 1];
  return v === undefined || v.startsWith('--') ? true : v;
}

/* ───────────────────────── helpers ───────────────────────── */

const keyOf = (p) => (WIN || MAC ? p.toLowerCase() : p);
// On macOS the "Data" volume is mounted at /System/Volumes/Data and firmlinked into /. Treat both spellings alike.
const MAC_DATA = '/System/Volumes/Data';
const normPath = (p) => (MAC && p.startsWith(MAC_DATA + '/') ? p.slice(MAC_DATA.length) : p);
const isInside = (parent, child) => {
  const a = keyOf(parent), b = keyOf(child);
  if (a === b) return false;
  const withSep = a.endsWith(path.sep) ? a : a + path.sep;
  return b.startsWith(withSep);
};
const exists = (p) => fsp.lstat(p).then(() => true, () => false);

function makeLimit(n) {
  let active = 0;
  const q = [];
  const next = () => {
    if (active >= n || !q.length) return;
    active++;
    const { fn, res, rej } = q.shift();
    fn().then(res, rej).finally(() => { active--; next(); });
  };
  return (fn) => new Promise((res, rej) => { q.push({ fn, res, rej }); next(); });
}
const io = makeLimit(64);

function run(cmd, args, opts = {}) {
  return new Promise((res, rej) =>
    execFile(cmd, args, { timeout: 900000, windowsHide: true, ...opts }, (err, so, se) =>
      err ? rej(Object.assign(err, { stderr: se })) : res(so)));
}

async function diskStats(p) {
  try {
    const s = await fsp.statfs(p);
    const total = Number(s.blocks) * Number(s.bsize);
    const free = Number(s.bavail) * Number(s.bsize);
    return { total, free, used: total - free };
  } catch { return null; }
}

/* ───────────────────────── categories ───────────────────────── */

const CATS = [
  ['video', 'Video', '#7c8cff', 'mp4 mov mkv avi wmv flv webm m4v mpg mpeg mts m2ts 3gp'],
  ['audio', 'Audio', '#c084fc', 'mp3 wav flac aac m4a ogg wma aiff opus mid midi'],
  ['images', 'Images', '#34d399', 'jpg jpeg png gif bmp tif tiff webp heic heif raw cr2 cr3 nef arw dng svg psd ai ico xcf'],
  ['docs', 'Documents', '#60a5fa', 'pdf doc docx xls xlsx ppt pptx txt md rtf odt ods odp pages numbers key epub mobi'],
  ['archives', 'Archives', '#fbbf24', 'zip tar gz tgz bz2 xz 7z rar zst lz4 cab'],
  ['installers', 'Installers & disk images', '#fb923c', 'dmg pkg iso exe msi deb rpm apk appimage ipa img'],
  ['code', 'Code & dev files', '#2dd4bf', 'js mjs cjs ts tsx jsx py java c cc cpp h hpp rs go rb php cs swift kt json xml yaml yml csv tsv sql map html css scss less lock class pyc jar dll so dylib node o a wasm'],
  ['vm', 'Virtual machines & databases', '#f472b6', 'vmdk vdi vhd vhdx qcow2 ova ovf vmem sqlite sqlite3 db mdb accdb ldb realm ibd sparseimage'],
  ['logs', 'Logs & temp', '#94a3b8', 'log tmp temp bak swp dmp crash old'],
  ['other', 'Everything else', '#64748b', ''],
];
const NC = CATS.length;
const EXT = new Map();
CATS.forEach((c, i) => c[3].split(' ').filter(Boolean).forEach((e) => EXT.set(e, i)));
const catIndex = (name) => {
  const i = name.lastIndexOf('.');
  if (i <= 0) return NC - 1;
  const v = EXT.get(name.slice(i + 1).toLowerCase());
  return v === undefined ? NC - 1 : v;
};
const dominant = (cat) => { let b = 0; for (let i = 1; i < cat.length; i++) if (cat[i] > cat[b]) b = i; return b; };

/* ───────────────────────── "space hog" rules ───────────────────────── */
// level: safe = regenerates by itself · caution = deletable but think first · manual = we only point at it
// mode : self = delete the folder · contents = empty it but keep the folder

const LOCALAPP = process.env.LOCALAPPDATA || path.join(HOME, 'AppData', 'Local');
const APPDATA = process.env.APPDATA || path.join(HOME, 'AppData', 'Roaming');
const J = path.join;

function buildPathRules() {
  const m = new Map();
  const add = (p, r) => m.set(keyOf(p), r);
  const cache = (label, desc, min = 20 * MB) => ({ id: 'cache', label, desc, level: 'safe', mode: 'contents', min });

  add(J(HOME, '.Trash'), { id: 'trash', label: 'Trash', desc: 'Files you already deleted but never emptied. Clearing this is permanent.', level: 'safe', mode: 'contents', min: 1 });
  add(J(HOME, '.local', 'share', 'Trash'), { id: 'trash', label: 'Trash', desc: 'Files you already deleted but never emptied. Clearing this is permanent.', level: 'safe', mode: 'contents', min: 1 });
  add(J(HOME, 'Library', 'Caches'), cache('App caches', 'Temporary data apps rebuild when they need it (browsers, Spotify, Homebrew…).'));
  add(J(HOME, '.cache'), cache('User cache', 'Per-app cache files. Apps recreate what they need.'));
  add(J(HOME, 'Library', 'Logs'), cache('Log files', 'Old application logs.', 10 * MB));
  add(J(HOME, 'Library', 'Developer', 'Xcode', 'DerivedData'), { id: 'xcode', label: 'Xcode build data', desc: 'Intermediate build products. Xcode rebuilds them (the next build will be slower).', level: 'safe', mode: 'contents', min: 20 * MB });
  add(J(HOME, 'Library', 'Developer', 'Xcode', 'iOS DeviceSupport'), { id: 'xcode', label: 'Xcode device support', desc: 'Debug symbols copied from devices you plugged in. Re-created on next connect.', level: 'safe', mode: 'contents', min: 50 * MB });
  add(J(HOME, 'Library', 'Developer', 'CoreSimulator'), { id: 'sim', label: 'iOS simulators', desc: 'Simulator runtimes and app data. Prefer `xcrun simctl delete unavailable`.', level: 'manual', mode: 'self', min: 200 * MB });
  add(J(HOME, 'Library', 'Application Support', 'MobileSync', 'Backup'), { id: 'ios-backup', label: 'iPhone / iPad backups', desc: 'Local device backups. Delete only ones you no longer need (Finder → device → Manage Backups).', level: 'manual', mode: 'self', min: 100 * MB });
  add(J(HOME, 'Library', 'Containers', 'com.docker.docker'), { id: 'docker', label: 'Docker Desktop data', desc: 'Docker images, containers and volumes live in one big disk file. Use `docker system prune`.', level: 'manual', mode: 'self', min: 200 * MB });
  add(J(LOCALAPP, 'Docker'), { id: 'docker', label: 'Docker Desktop data', desc: 'Docker images, containers and volumes. Use `docker system prune`.', level: 'manual', mode: 'self', min: 200 * MB });
  add(J(HOME, 'Downloads'), { id: 'downloads', label: 'Downloads folder', desc: 'Usually full of installers and one-off files. Open it in the explorer and review.', level: 'manual', mode: 'self', min: 200 * MB });
  add(J(HOME, '.npm'), { id: 'pkg-cache', label: 'npm cache', desc: 'Downloaded packages. npm re-downloads when needed.', level: 'safe', mode: 'contents', min: 20 * MB });
  add(J(HOME, '.gradle', 'caches'), { id: 'pkg-cache', label: 'Gradle cache', desc: 'Downloaded dependencies and build caches. Re-downloaded on next build.', level: 'safe', mode: 'contents', min: 50 * MB });
  add(J(HOME, '.m2', 'repository'), { id: 'pkg-cache', label: 'Maven repository', desc: 'Downloaded Maven artifacts. Re-downloaded on next build.', level: 'safe', mode: 'contents', min: 50 * MB });
  add(J(HOME, '.cargo', 'registry'), { id: 'pkg-cache', label: 'Cargo registry', desc: 'Downloaded Rust crates. Re-downloaded on next build.', level: 'safe', mode: 'contents', min: 50 * MB });
  add(J(HOME, '.pnpm-store'), { id: 'pkg-cache', label: 'pnpm store', desc: 'Shared package store. Projects using it will re-fetch what is missing.', level: 'caution', mode: 'contents', min: 100 * MB });
  add(J(HOME, 'Library', 'pnpm'), { id: 'pkg-cache', label: 'pnpm store', desc: 'Shared package store. Projects using it will re-fetch what is missing.', level: 'caution', mode: 'contents', min: 100 * MB });
  add(J(LOCALAPP, 'pnpm'), { id: 'pkg-cache', label: 'pnpm store', desc: 'Shared package store. Projects using it will re-fetch what is missing.', level: 'caution', mode: 'contents', min: 100 * MB });
  add(J(APPDATA, 'npm-cache'), { id: 'pkg-cache', label: 'npm cache', desc: 'Downloaded packages. npm re-downloads when needed.', level: 'safe', mode: 'contents', min: 20 * MB });
  add(J(LOCALAPP, 'Temp'), cache('Windows temp files', 'Scratch files left behind by apps and installers. Files in use are skipped.', 10 * MB));
  add(J(LOCALAPP, 'Microsoft', 'Windows', 'INetCache'), cache('Internet cache', 'Cached web content from Windows components.', 20 * MB));
  add(J(LOCALAPP, 'CrashDumps'), cache('Crash dumps', 'Memory dumps from crashed programs.', 5 * MB));
  add(J(LOCALAPP, 'pip', 'Cache'), cache('pip cache', 'Downloaded Python packages.', 20 * MB));
  return m;
}

const NAME_RULES = [
  { names: new Set(['node_modules']), id: 'node_modules', label: 'node_modules', desc: 'JavaScript dependencies. Rebuild any time with npm / yarn / pnpm install.', level: 'safe', mode: 'self', min: 30 * MB },
  { names: new Set(['.next', '.nuxt', '.turbo', '.parcel-cache', '.svelte-kit', '.vite']), id: 'build-cache', label: 'Framework build cache', desc: 'Generated by your dev server / build. Recreated on next run.', level: 'safe', mode: 'self', min: 20 * MB },
  { names: new Set(['__pycache__', '.pytest_cache', '.mypy_cache', '.ruff_cache', '.tox']), id: 'py-cache', label: 'Python cache', desc: 'Compiled bytecode and tool caches. Recreated automatically.', level: 'safe', mode: 'self', min: 10 * MB },
  { names: new Set(['.venv', 'venv']), id: 'venv', label: 'Python virtualenv', desc: 'Project environment. Recreate with `python -m venv` + pip install (keep requirements.txt!).', level: 'caution', mode: 'self', min: 100 * MB },
  { names: new Set(['DerivedData']), id: 'xcode', label: 'Xcode DerivedData', desc: 'Intermediate Xcode build output. Rebuilt on demand.', level: 'safe', mode: 'self', min: 20 * MB },
  { names: new Set(['target']), needs: (s) => s.has('Cargo.toml') || s.has('pom.xml') || s.has('build.gradle'), id: 'build-out', label: 'Build output (target)', desc: 'Compiled output from Rust / Maven / Gradle. Rebuilt on next build.', level: 'safe', mode: 'self', min: 50 * MB },
  { names: new Set(['Pods']), needs: (s) => s.has('Podfile'), id: 'pods', label: 'CocoaPods', desc: 'Restored with `pod install`.', level: 'caution', mode: 'self', min: 50 * MB },
  { names: new Set(['Cache', 'Code Cache', 'GPUCache', 'GrShaderCache', 'ShaderCache', 'Cache_Data', 'CachedData', 'CacheStorage']), id: 'app-cache', label: 'App cache', desc: 'Browser / Electron app cache. Rebuilt as you use the app.', level: 'safe', mode: 'contents', min: 50 * MB },
  { names: new Set(['.git']), id: 'git', label: 'Git history', desc: 'Repository history — do NOT delete. If it is huge, try `git gc --aggressive --prune=now`.', level: 'manual', mode: 'self', min: 300 * MB },
];

/* ───────────────────────── safety guard ───────────────────────── */

function blockedTrees() {
  const list = WIN
    ? [process.env.SystemRoot || 'C:\\Windows', process.env.ProgramFiles || 'C:\\Program Files',
       process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', process.env.ProgramData || 'C:\\ProgramData',
       'C:\\System Volume Information', 'C:\\$Recycle.Bin']
    : ['/bin', '/sbin', '/usr', '/etc', '/boot', '/dev', '/proc', '/sys', '/lib', '/lib32', '/lib64', '/System',
       '/Library', '/Applications', '/opt', '/snap', '/var/lib', '/private/etc', '/private/var/db', '/Volumes'];
  list.push(J(HOME, '.ssh'), J(HOME, '.gnupg'), J(HOME, 'Library', 'Keychains'));
  return list;
}
const PROTECTED_EXACT = ['Documents', 'Desktop', 'Pictures', 'Music', 'Movies', 'Videos', 'Downloads', 'Library',
  'AppData', 'Applications', '.config', '.local', 'OneDrive', 'Dropbox', 'iCloud Drive'].map((n) => keyOf(J(HOME, n)));
const BLOCKED = blockedTrees();

function guard(ctx, p) {
  if (!path.isAbsolute(p) || path.resolve(p) !== p) return { ok: false, reason: 'Invalid path' };
  if (!ctx) return { ok: false, reason: 'No scan loaded' };
  if (path.parse(p).root === p) return { ok: false, reason: 'Refusing to touch a drive root' };
  if (!isInside(ctx.root, p)) return { ok: false, reason: 'Outside the scanned folder' };
  const g = normPath(p);
  if (keyOf(g) === keyOf(HOME) || isInside(g, HOME)) return { ok: false, reason: 'Protected: your home folder' };
  if (isInside(p, APP_DIR) || keyOf(p) === keyOf(APP_DIR) || isInside(APP_DIR, p)) return { ok: false, reason: 'Protected: Ounda itself' };
  for (const b of BLOCKED) if (keyOf(g) === keyOf(b) || isInside(b, g)) return { ok: false, reason: 'Protected system or credentials location' };
  if (PROTECTED_EXACT.includes(keyOf(g))) return { ok: false, reason: 'Protected: delete items inside this folder instead of the folder itself' };
  return { ok: true };
}

/* ───────────────────────── scanning ───────────────────────── */

let S = null; // current scan context
let DUP = null; // duplicate finder state

function skipSet() {
  const s = new Set();
  if (WIN) return s;
  ['/proc', '/sys', '/dev', '/run', '/mnt', '/media', '/lost+found', '/snap', '/Volumes', '/System/Volumes/VM',
   '/System/Volumes/Preboot', '/System/Volumes/Update', '/System/Volumes/xarts', '/System/Volumes/iSCPreboot',
   '/System/Volumes/Hardware', '/private/var/vm'].forEach((p) => s.add(p));
  return s;
}

function trackTop(ctx, p, s, m, c) {
  if (s < ctx.topMin) return;
  ctx.top.push({ p, s, m, c });
  if (ctx.top.length > 4000) {
    ctx.top.sort((a, b) => b.s - a.s);
    ctx.top.length = 2000;
    ctx.topMin = ctx.top[1999].s;
  }
}

function matchRule(ctx, dir, name, parentNames) {
  const pr = ctx.pathRules.get(keyOf(normPath(dir)));
  if (pr) return pr;
  for (const r of NAME_RULES) if (r.names.has(name) && (!r.needs || r.needs(parentNames))) return r;
  return null;
}

async function walkDir(ctx, dir, name, parentNames, inHog) {
  const node = { n: name, s: 0, f: 0, cat: new Array(NC).fill(0), d: [], fl: [], o: 0, oc: 0 };
  if (ctx.cancel) return node;
  ctx.dirs++;
  ctx.cur = dir;
  let entries;
  try { entries = await io(() => fsp.readdir(dir, { withFileTypes: true })); }
  catch { ctx.errors++; return node; }

  const names = new Set(entries.map((e) => e.name));
  const rule = matchRule(ctx, dir, name, parentNames);
  const hogHere = inHog || !!rule;
  const subdirs = [], files = [];
  for (const e of entries) {
    if (e.isSymbolicLink()) continue;
    if (e.isDirectory()) { if (!ctx.skip.has(J(dir, e.name))) subdirs.push(e.name); }
    else if (e.isFile()) files.push(e.name);
  }

  await Promise.all(files.map(async (fname) => {
    if (ctx.cancel) return;
    const p = J(dir, fname);
    let st;
    try { st = await io(() => fsp.lstat(p)); } catch { ctx.errors++; return; }
    if (st.nlink > 1) {
      const k = st.dev + ':' + st.ino;
      if (ctx.links.has(k)) return;
      ctx.links.add(k);
    }
    const size = WIN ? st.size : st.blocks * 512;
    const ci = catIndex(fname);
    node.s += size; node.f++; node.cat[ci] += size;
    ctx.files++; ctx.bytes += size; ctx.catSize[ci] += size;
    if (size >= 256 * 1024) {
      node.fl.push({ n: fname, s: size, m: st.mtimeMs, c: ci });
      trackTop(ctx, p, size, st.mtimeMs, ci);
    } else { node.o += size; node.oc++; }
  }));

  node.fl.sort((a, b) => b.s - a.s);
  const keep = [];
  for (const f of node.fl) {
    if (f.s >= MB || keep.length < 30) keep.push(f); else { node.o += f.s; node.oc++; }
  }
  node.fl = keep;

  const kids = await Promise.all(subdirs.map((sn) => walkDir(ctx, J(dir, sn), sn, names, hogHere)));
  kids.sort((a, b) => b.s - a.s);
  kids.forEach((k, i) => {
    node.s += k.s; node.f += k.f;
    for (let c = 0; c < NC; c++) node.cat[c] += k.cat[c];
    if (k.s === 0) return;
    if (k.s >= 2 * MB || i < 25) node.d.push(k); else { node.o += k.s; node.oc++; }
  });

  if (rule && !inHog && node.s >= rule.min) {
    ctx.hogs.push({ path: dir, name, size: node.s, files: node.f, id: rule.id, label: rule.label, desc: rule.desc, level: rule.level, mode: rule.mode });
  }
  return node;
}

function newCtx(root) {
  return {
    root, state: 'scanning', startedAt: Date.now(), files: 0, dirs: 0, bytes: 0, errors: 0, cur: root, cancel: false,
    links: new Set(), top: [], topMin: 0, hogs: [], hogMap: new Map(), skip: skipSet(), pathRules: buildPathRules(),
    catSize: new Array(NC).fill(0), tree: null,
  };
}

function finalize(ctx) {
  ctx.top.sort((a, b) => b.s - a.s);
  ctx.top = ctx.top.slice(0, 1500);
  rebuildHogs(ctx);
}
function rebuildHogs(ctx) {
  ctx.hogs.sort((a, b) => b.size - a.size);
  ctx.hogMap = new Map(ctx.hogs.map((h) => [keyOf(h.path), h]));
}

async function runScan(root) {
  const ctx = newCtx(root);
  S = ctx; DUP = null;
  try {
    ctx.tree = await walkDir(ctx, root, path.basename(root) || root, new Set(), false);
    ctx.state = ctx.cancel ? 'cancelled' : 'done';
  } catch (e) { ctx.state = 'error'; ctx.error = String(e && e.message || e); }
  ctx.finishedAt = Date.now();
  if (!ctx.tree) ctx.tree = { n: root, s: 0, f: 0, cat: new Array(NC).fill(0), d: [], fl: [], o: 0, oc: 0 };
  finalize(ctx);
}

function wholeDiskRoot() {
  if (WIN) return path.parse(HOME).root;
  if (MAC && fs.existsSync('/System/Volumes/Data')) return '/System/Volumes/Data';
  return '/';
}

/* ───────────────────────── tree navigation / edits ───────────────────────── */

function locate(ctx, abs) {
  const rel = path.relative(ctx.root, abs);
  if (rel === '') return { node: ctx.tree, chain: [ctx.tree], kind: 'dir' };
  if (rel.startsWith('..') || path.isAbsolute(rel)) return null;
  const segs = rel.split(path.sep);
  let node = ctx.tree;
  const chain = [node];
  for (let i = 0; i < segs.length; i++) {
    const seg = segs[i], last = i === segs.length - 1;
    const d = node.d.find((x) => x.n === seg);
    if (d) { node = d; chain.push(node); if (last) return { node, chain, kind: 'dir' }; continue; }
    if (last) {
      const f = node.fl.find((x) => x.n === seg);
      if (f) return { node: f, parent: node, chain, kind: 'file' };
    }
    return null;
  }
  return null;
}

function purgeUnder(ctx, p) {
  const k = keyOf(p);
  const under = (q) => { const kq = keyOf(q); return kq === k || kq.startsWith(k + path.sep); };
  ctx.top = ctx.top.filter((t) => !under(t.p));
  ctx.hogs = ctx.hogs.filter((h) => !under(h.path));
}

function removeFromTree(ctx, p) {
  const loc = locate(ctx, p);
  if (!loc) { purgeUnder(ctx, p); rebuildHogs(ctx); return; }
  const n = loc.node;
  const isDir = loc.kind === 'dir';
  const ancestors = isDir ? loc.chain.slice(0, -1) : loc.chain;
  const parent = isDir ? ancestors[ancestors.length - 1] : loc.parent;
  if (!parent) return;
  for (const a of ancestors) {
    a.s -= n.s;
    if (isDir) { a.f -= n.f; for (let i = 0; i < NC; i++) a.cat[i] -= n.cat[i]; }
    else { a.f -= 1; a.cat[n.c] -= n.s; }
  }
  if (isDir) parent.d = parent.d.filter((x) => x !== n); else parent.fl = parent.fl.filter((x) => x !== n);
  purgeUnder(ctx, p);
  rebuildHogs(ctx);
}

async function refreshPath(ctx, p) {
  const loc = locate(ctx, p);
  if (!loc || loc.kind !== 'dir' || loc.chain.length < 2) return;
  const old = loc.node;
  const ancestors = loc.chain.slice(0, -1);
  const parent = ancestors[ancestors.length - 1];
  const tmp = newCtx(p);
  tmp.skip = ctx.skip;
  const fresh = await walkDir(tmp, p, old.n, new Set(), false);
  const ds = fresh.s - old.s, df = fresh.f - old.f;
  for (const a of ancestors) { a.s += ds; a.f += df; for (let i = 0; i < NC; i++) a.cat[i] += fresh.cat[i] - old.cat[i]; }
  const idx = parent.d.indexOf(old);
  if (idx >= 0) parent.d[idx] = fresh;
  purgeUnder(ctx, p);
  ctx.top.push(...tmp.top);
  ctx.top.sort((a, b) => b.s - a.s);
  ctx.hogs.push(...tmp.hogs);
  rebuildHogs(ctx);
}

/* ───────────────────────── trash / delete ───────────────────────── */

async function uniqueDest(dir, name) {
  let dest = J(dir, name), i = 1;
  const ext = path.extname(name), base = path.basename(name, ext);
  while (await exists(dest)) dest = J(dir, `${base} ${i++}${ext}`);
  return dest;
}
async function moveAcross(src, dest) {
  try { await fsp.rename(src, dest); }
  catch (e) {
    if (e.code !== 'EXDEV') throw e;
    await fsp.cp(src, dest, { recursive: true, preserveTimestamps: true, verbatimSymlinks: true });
    await fsp.rm(src, { recursive: true, force: true });
  }
}
async function manualTrash(p) {
  if (MAC) {
    const dest = await uniqueDest(J(HOME, '.Trash'), path.basename(p));
    return moveAcross(p, dest);
  }
  const base = process.env.XDG_DATA_HOME || J(HOME, '.local', 'share');
  const files = J(base, 'Trash', 'files'), info = J(base, 'Trash', 'info');
  await fsp.mkdir(files, { recursive: true }); await fsp.mkdir(info, { recursive: true });
  const dest = await uniqueDest(files, path.basename(p));
  const d = new Date(), pad = (n) => String(n).padStart(2, '0');
  const stamp = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  await fsp.writeFile(J(info, path.basename(dest) + '.trashinfo'), `[Trash Info]\nPath=${encodeURI(p)}\nDeletionDate=${stamp}\n`);
  await moveAcross(p, dest);
}
async function trash(p) {
  if (MAC) {
    try {
      await run('osascript', ['-e', 'on run argv', '-e', 'tell application "Finder" to delete (POSIX file (item 1 of argv))', '-e', 'end run', p]);
      return;
    } catch { return manualTrash(p); }
  }
  if (WIN) {
    const script = "Add-Type -AssemblyName Microsoft.VisualBasic; $p=$env:SPACESCOPE_PATH; " +
      "if (Test-Path -LiteralPath $p -PathType Container) { [Microsoft.VisualBasic.FileIO.FileSystem]::DeleteDirectory($p,'OnlyErrorDialogs','SendToRecycleBin') } " +
      "else { [Microsoft.VisualBasic.FileIO.FileSystem]::DeleteFile($p,'OnlyErrorDialogs','SendToRecycleBin') }";
    await run('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script], { env: { ...process.env, SPACESCOPE_PATH: p } });
    return;
  }
  for (const [cmd, a] of [['gio', ['trash', '--', p]], ['trash-put', ['--', p]]]) {
    try { await run(cmd, a); return; } catch (e) { if (e.code !== 'ENOENT') { /* try next */ } }
  }
  return manualTrash(p);
}

async function clearContents(p) {
  let failed = 0;
  let names = [];
  try { names = await fsp.readdir(p); } catch { return { failed: 1 }; }
  for (const n of names) {
    try { await fsp.rm(J(p, n), { recursive: true, force: true, maxRetries: 2, retryDelay: 100 }); }
    catch { failed++; }
  }
  return { failed };
}

async function handleDelete(body) {
  const ctx = S;
  if (!ctx || ctx.state !== 'done') throw httpErr(409, 'Run a scan first');
  const wanted = body.mode === 'permanent' ? 'permanent' : 'trash';
  const before = await diskStats(ctx.root);
  const results = [];
  const paths = Array.isArray(body.paths) ? body.paths.slice(0, 5000) : [];
  for (const raw of paths) {
    const p = path.resolve(String(raw));
    const g = guard(ctx, p);
    if (!g.ok) { results.push({ p, ok: false, error: g.reason }); continue; }
    let st;
    try { st = await fsp.lstat(p); }
    catch { results.push({ p, ok: false, gone: true, error: 'Already gone' }); removeFromTree(ctx, p); continue; }
    const hog = ctx.hogMap.get(keyOf(p));
    if (hog && hog.level === 'manual') { results.push({ p, ok: false, error: 'This one needs a manual clean-up (see the note on its card)' }); continue; }
    const loc = locate(ctx, p);
    const sizeBefore = loc ? loc.node.s : (st.isFile() ? (WIN ? st.size : st.blocks * 512) : 0);
    let effective = wanted, failed = 0;
    try {
      if (hog && hog.mode === 'contents') {
        effective = 'permanent';
        failed = (await clearContents(p)).failed;
      } else if (wanted === 'permanent') {
        await fsp.rm(p, { recursive: true, force: true, maxRetries: 2, retryDelay: 100 });
      } else {
        await trash(p);
      }
    } catch (e) {
      results.push({ p, ok: false, error: (e && (e.code || e.message)) || 'Failed' });
      continue;
    }
    if (await exists(p)) { if (loc && loc.kind === 'dir') await refreshPath(ctx, p); }
    else removeFromTree(ctx, p);
    if (hog && hog.mode === 'contents' && !(await exists(p))) { /* folder vanished — already handled */ }
    results.push({ p, ok: failed === 0, partial: failed > 0, failed, freed: sizeBefore, effective });
  }
  const after = await diskStats(ctx.root);
  return { results, disk: after, diskBefore: before };
}

async function revealPath(p) {
  if (MAC) return run('open', ['-R', p]);
  if (WIN) { spawn('explorer.exe', ['/select,', p], { detached: true, stdio: 'ignore' }).on('error', () => {}).unref(); return; }
  const d = (await fsp.lstat(p)).isDirectory() ? p : path.dirname(p);
  spawn('xdg-open', [d], { detached: true, stdio: 'ignore' }).on('error', () => {}).unref();
}

/* ───────────────────────── duplicate finder ───────────────────────── */

async function quickHash(p, size) {
  const fh = await fsp.open(p, 'r');
  try {
    const buf = Buffer.alloc(65536);
    const h = crypto.createHash('sha1');
    let r = await fh.read(buf, 0, 65536, 0);
    h.update(buf.subarray(0, r.bytesRead));
    if (size > 131072) { r = await fh.read(buf, 0, 65536, Math.max(0, size - 65536)); h.update(buf.subarray(0, r.bytesRead)); }
    return h.digest('hex');
  } finally { await fh.close(); }
}
function fullHash(p, onChunk) {
  return new Promise((res, rej) => {
    const h = crypto.createHash('sha1');
    const s = fs.createReadStream(p, { highWaterMark: 1 << 20 });
    s.on('data', (c) => { h.update(c); onChunk(c.length); });
    s.on('end', () => res(h.digest('hex')));
    s.on('error', rej);
  });
}
async function pool(items, n, fn) {
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => {
    while (i < items.length) { const it = items[i++]; await fn(it); }
  }));
}

function startDuplicates() {
  const ctx = S;
  if (!ctx || ctx.state !== 'done') throw httpErr(409, 'Run a scan first');
  const d = DUP = { state: 'running', phase: 'Collecting candidates…', total: 0, done: 0, groups: [], cancel: false };
  (async () => {
    try {
      const cands = [];
      (function collect(node, dir) {
        for (const f of node.fl) if (f.s >= MB) cands.push({ p: J(dir, f.n), m: f.m });
        for (const k of node.d) collect(k, J(dir, k.n));
      })(ctx.tree, ctx.root);
      d.phase = 'Comparing sizes…';
      const bySize = new Map();
      await Promise.all(cands.map(async (c) => {
        try { const st = await io(() => fsp.lstat(c.p)); c.rs = st.size; if (c.rs >= MB) (bySize.get(c.rs) || bySize.set(c.rs, []).get(c.rs)).push(c); } catch { /* skip */ }
      }));
      let groups = [...bySize.values()].filter((g) => g.length > 1);
      d.phase = 'Quick-checking candidates…';
      const quick = new Map();
      await pool(groups.flat(), 6, async (c) => {
        if (d.cancel) return;
        try { const k = c.rs + ':' + await quickHash(c.p, c.rs); (quick.get(k) || quick.set(k, []).get(k)).push(c); } catch { /* skip */ }
      });
      groups = [...quick.values()].filter((g) => g.length > 1);
      d.total = groups.reduce((a, g) => a + g.reduce((x, c) => x + c.rs, 0), 0);
      d.phase = 'Verifying byte-for-byte…';
      const out = [];
      for (const g of groups) {
        if (d.cancel) break;
        const full = new Map();
        await pool(g, 3, async (c) => {
          try { const h = await fullHash(c.p, (n) => { d.done += n; }); (full.get(h) || full.set(h, []).get(h)).push(c); } catch { /* skip */ }
        });
        for (const fg of full.values()) if (fg.length > 1) {
          out.push({ size: fg[0].rs, wasted: fg[0].rs * (fg.length - 1), files: fg.map((c) => ({ p: c.p, m: c.m })) });
        }
      }
      out.sort((a, b) => b.wasted - a.wasted);
      d.groups = out.slice(0, 300);
      d.state = d.cancel ? 'cancelled' : 'done';
    } catch (e) { d.state = 'error'; d.error = String(e && e.message || e); }
  })();
}

/* ───────────────────────── HTTP API ───────────────────────── */

function httpErr(status, message) { return Object.assign(new Error(message), { status }); }

function statusView(ctx) {
  if (!ctx) return { state: 'idle' };
  return {
    state: ctx.state, root: ctx.root, files: ctx.files, dirs: ctx.dirs, bytes: ctx.bytes, errors: ctx.errors,
    cur: ctx.cur, startedAt: ctx.startedAt, finishedAt: ctx.finishedAt || null, catSize: ctx.catSize, error: ctx.error || null,
  };
}

async function summaryView(ctx) {
  const t = ctx.tree;
  return {
    root: ctx.root, state: ctx.state, files: t.f, dirs: ctx.dirs, bytes: t.s, errors: ctx.errors,
    startedAt: ctx.startedAt, finishedAt: ctx.finishedAt,
    disk: await diskStats(ctx.root),
    categories: CATS.map((c, i) => ({ id: c[0], name: c[1], color: c[2], size: Math.max(0, t.cat[i]) })),
    top: ctx.top.map((x) => ({ p: x.p, s: x.s, m: x.m, c: x.c })),
    hogs: ctx.hogs.map((h) => ({ ...h, deletable: h.level !== 'manual' })),
    topFolders: t.d.slice(0, 10).map((d) => ({ n: d.n, p: J(ctx.root, d.n), s: d.s, c: dominant(d.cat) })),
    looseBytes: t.fl.reduce((a, f) => a + f.s, 0) + t.o,
  };
}

function nodeView(ctx, abs) {
  const loc = locate(ctx, abs);
  if (!loc || loc.kind !== 'dir') return null;
  const n = loc.node;
  const items = [];
  for (const d of n.d) if (d.s > 0) items.push({ t: 'd', n: d.n, p: J(abs, d.n), s: d.s, f: d.f, c: dominant(d.cat) });
  for (const f of n.fl) items.push({ t: 'f', n: f.n, p: J(abs, f.n), s: f.s, m: f.m, c: f.c });
  items.sort((a, b) => b.s - a.s);
  return { path: abs, name: n.n, size: n.s, files: n.f, other: { s: n.o, c: n.oc }, items, isRoot: abs === ctx.root, cat: n.cat };
}

function readBody(req) {
  return new Promise((res, rej) => {
    let size = 0; const chunks = [];
    req.on('data', (c) => { size += c.length; if (size > 8 * MB) { rej(httpErr(413, 'Body too large')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => { try { res(chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {}); } catch { rej(httpErr(400, 'Bad JSON')); } });
    req.on('error', rej);
  });
}

let PORT = 4577;
const send = (res, status, obj, type = 'application/json; charset=utf-8') => {
  const body = typeof obj === 'string' ? obj : JSON.stringify(obj);
  res.writeHead(status, { 'content-type': type, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' });
  res.end(body);
};

const MIME_TYPES = new Map([
  ['.css', 'text/css; charset=utf-8'],
  ['.html', 'text/html; charset=utf-8'],
  ['.ico', 'image/x-icon'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'],
  ['.map', 'application/json; charset=utf-8'],
  ['.png', 'image/png'],
  ['.svg', 'image/svg+xml'],
  ['.txt', 'text/plain; charset=utf-8'],
  ['.webp', 'image/webp'],
  ['.woff', 'font/woff'],
  ['.woff2', 'font/woff2'],
]);

async function serveStatic(urlPath, req, res) {
  let decoded;
  try { decoded = decodeURIComponent(urlPath); }
  catch { return send(res, 400, 'Invalid URL', 'text/plain; charset=utf-8'); }

  const relative = decoded.replace(/^[/\\]+/, '');
  const requested = path.resolve(STATIC_DIR, relative || 'index.html');
  if ((!isInside(STATIC_DIR, requested) && requested !== J(STATIC_DIR, 'index.html')) || (requested === STATIC_DIR && decoded !== '/')) {
    return send(res, 404, 'Not found', 'text/plain; charset=utf-8');
  }

  const candidates = [requested];
  if (!path.extname(relative)) {
    const routePath = relative.replace(/[\\/]+$/, '');
    if (routePath) candidates.push(path.resolve(STATIC_DIR, routePath + '.html'));
    if (decoded.endsWith('/') && routePath) candidates.push(path.resolve(STATIC_DIR, routePath, 'index.html'));
  }

  let file;
  for (const candidate of candidates) {
    if (!isInside(STATIC_DIR, candidate)) continue;
    try {
      const stat = await fsp.stat(candidate);
      if (stat.isFile()) { file = candidate; break; }
    } catch (e) {
      if (e.code !== 'ENOENT' && e.code !== 'ENOTDIR') throw e;
    }
  }

  if (!file) {
    if (decoded === '/' && !await exists(J(STATIC_DIR, 'index.html'))) {
      return send(res, 503, 'Ounda frontend is not built yet. Run `npm run build`, then start the server again.', 'text/plain; charset=utf-8');
    }
    return send(res, 404, 'Not found', 'text/plain; charset=utf-8');
  }

  const extension = path.extname(file).toLowerCase();
  let body = await fsp.readFile(file);
  if (extension === '.html') body = Buffer.from(body.toString('utf8').replace(/__TOKEN__/g, TOKEN));
  const immutable = file.startsWith(J(STATIC_DIR, '_next') + path.sep);
  res.writeHead(200, {
    'content-type': MIME_TYPES.get(extension) || 'application/octet-stream',
    'cache-control': extension === '.html' ? 'no-store' : immutable ? 'public, max-age=31536000, immutable' : 'public, max-age=3600',
    'x-content-type-options': 'nosniff',
  });
  res.end(req.method === 'HEAD' ? undefined : body);
}

async function route(req, res) {
  const host = String(req.headers.host || '').toLowerCase();
  if (host !== `127.0.0.1:${PORT}` && host !== `localhost:${PORT}`) return send(res, 403, { error: 'Bad host' });
  const url = new URL(req.url, `http://${host}`);

  if (!url.pathname.startsWith('/api/')) {
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Method not allowed', 'text/plain; charset=utf-8');
    return serveStatic(url.pathname, req, res);
  }

  if (req.headers['x-token'] !== TOKEN) return send(res, 401, { error: 'Unauthorized' });
  if (req.method === 'POST') {
    const origin = req.headers.origin;
    if (origin && origin !== `http://127.0.0.1:${PORT}` && origin !== `http://localhost:${PORT}`) return send(res, 403, { error: 'Bad origin' });
  }

  const p = url.pathname;
  if (p === '/api/boot') {
    return send(res, 200, {
      platform: PLATFORM, sep: path.sep, home: HOME, host: os.hostname(),
      roots: { home: HOME, disk: wholeDiskRoot() }, disk: await diskStats(HOME),
      diskAll: await diskStats(wholeDiskRoot()), preset: arg('root', null),
    });
  }
  if (p === '/api/browse') {
    const requested = url.searchParams.get('path') || HOME;
    const root = path.resolve(requested.replace(/^~(?=$|[\\/])/, HOME));
    let stat;
    try { stat = await fsp.stat(root); } catch { throw httpErr(400, 'That folder does not exist'); }
    if (!stat.isDirectory()) throw httpErr(400, 'That is not a folder');

    let entries;
    try { entries = await fsp.readdir(root, { withFileTypes: true }); }
    catch (error) {
      if (error.code === 'EACCES' || error.code === 'EPERM') throw httpErr(403, 'You do not have permission to browse this folder.');
      throw httpErr(400, `Could not read this folder: ${error.message}`);
    }

    const parent = path.dirname(root);
    const directories = entries
      .filter((entry) => entry.isDirectory())
      .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }))
      .map((entry) => ({ name: entry.name, path: path.join(root, entry.name) }));
    return send(res, 200, { path: root, parentPath: parent === root ? null : parent, directories });
  }
  if (p === '/api/disk') {
    const q = url.searchParams.get('path') || HOME;
    return send(res, 200, { disk: await diskStats(q) });
  }
  if (p === '/api/status') return send(res, 200, statusView(S));
  if (p === '/api/scan' && req.method === 'POST') {
    const body = await readBody(req);
    if (S && S.state === 'scanning') throw httpErr(409, 'A scan is already running');
    const root = path.resolve(String(body.root || HOME).replace(/^~(?=$|[\\/])/, HOME));
    let st;
    try { st = await fsp.stat(root); } catch { throw httpErr(400, 'That folder does not exist'); }
    if (!st.isDirectory()) throw httpErr(400, 'That is not a folder');
    runScan(root);
    return send(res, 200, { ok: true, root });
  }
  if (p === '/api/scan/cancel' && req.method === 'POST') { if (S) S.cancel = true; return send(res, 200, { ok: true }); }
  if (p === '/api/summary') {
    if (!S || S.state === 'scanning') throw httpErr(409, 'No finished scan');
    return send(res, 200, await summaryView(S));
  }
  if (p === '/api/node') {
    if (!S || !S.tree) throw httpErr(409, 'No scan');
    const abs = path.resolve(url.searchParams.get('path') || S.root);
    const v = nodeView(S, abs);
    if (!v) throw httpErr(404, 'Not in the scan results');
    return send(res, 200, v);
  }
  if (p === '/api/delete' && req.method === 'POST') return send(res, 200, await handleDelete(await readBody(req)));
  if (p === '/api/reveal' && req.method === 'POST') {
    const body = await readBody(req);
    const abs = path.resolve(String(body.path || ''));
    if (!S || !(isInside(S.root, abs) || abs === S.root)) throw httpErr(403, 'Outside the scanned folder');
    await revealPath(abs);
    return send(res, 200, { ok: true });
  }
  if (p === '/api/duplicates/start' && req.method === 'POST') { startDuplicates(); return send(res, 200, { ok: true }); }
  if (p === '/api/duplicates/cancel' && req.method === 'POST') { if (DUP) DUP.cancel = true; return send(res, 200, { ok: true }); }
  if (p === '/api/duplicates') {
    if (!DUP) return send(res, 200, { state: 'idle' });
    return send(res, 200, { state: DUP.state, phase: DUP.phase, total: DUP.total, done: DUP.done, groups: DUP.state === 'done' || DUP.state === 'cancelled' ? DUP.groups : [], error: DUP.error || null });
  }
  return send(res, 404, { error: 'Not found' });
}

const server = http.createServer((req, res) => {
  route(req, res).catch((e) => {
    if (!res.headersSent) send(res, e.status || 500, { error: e.message || 'Server error' });
  });
});

function listen(port, tries = 0) {
  server.once('error', (e) => {
    if (e.code === 'EADDRINUSE' && tries < 20) listen(port + 1, tries + 1);
    else { console.error(e.message); process.exit(1); }
  });
  server.listen(port, '127.0.0.1', () => {
    PORT = server.address().port;
    const actualUrl = `http://127.0.0.1:${PORT}/`;
    console.log(`\n  Ounda is running at ${actualUrl}\n  (only reachable from this computer — press Ctrl+C to stop)\n`);
    if (!arg('no-open', false)) openBrowser(actualUrl);
  });
}

function openBrowser(url) {
  try {
    const opts = { detached: true, stdio: 'ignore', windowsHide: true };
    const child = MAC ? spawn('open', [url], opts) : WIN ? spawn('cmd', ['/c', 'start', '', url], opts) : spawn('xdg-open', [url], opts);
    child.on('error', () => {});
    child.unref();
  } catch { /* the URL is printed above */ }
}

const requestedPort = Number(arg('port', 4577));
listen(Number.isInteger(requestedPort) && requestedPort >= 0 && requestedPort <= 65535 ? requestedPort : 4577);
