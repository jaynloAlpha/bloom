#!/usr/bin/env node
/**
 * 日志分析器（本地跑，不需要装任何依赖）
 *
 *   node tools/logs.js --find                      只找日志文件，打印路径
 *   node tools/logs.js                              自动找 + 概览
 *   node tools/logs.js <path>                       指定文件
 *   node tools/logs.js --stats                      只看统计与异常
 *   node tools/logs.js --level=warn                 只看 warn 及以上（默认 info）
 *   node tools/logs.js --grep=input                 只含关键字的行
 *   node tools/logs.js --tail=120                   看最后 120 行（默认 40）
 */
const fs = require('fs');
const path = require('path');
const os = require('os');

const LINE = /^(\d+\.\d+)s \[(trace|debug|info|warn|error)\]\[([^\]]+)\] (.*)$/;
const RANK = { trace: 0, debug: 1, info: 2, warn: 3, error: 4 };
const SKIP_DIRS = new Set(['node_modules', 'Cache', 'Code Cache', 'GPUCache', 'blob_storage', '.git']);

function args(argv) {
  const out = { file: '', level: 'info', tail: 40, grep: '', stats: false, find: false, all: false };
  for (const a of argv.slice(2)) {
    if (a === '--find') out.find = true;
    else if (a === '--stats') out.stats = true;
    else if (a === '--all') out.all = true;
    else if (a.startsWith('--level=')) out.level = a.slice(8);
    else if (a.startsWith('--tail=')) out.tail = parseInt(a.slice(7), 10) || 40;
    else if (a.startsWith('--grep=')) out.grep = a.slice(7);
    else if (!a.startsWith('--')) out.file = a;
  }
  return out;
}

// 一次运行以 "===== boot" 分隔；默认只看最后一次，--all 看全部
function splitSessions(rows) {
  const sessions = [];
  let cur = { header: null, rows: [] };
  for (const r of rows) {
    if (r.level === 'raw' && /^===== boot/.test(r.text)) {
      if (cur.header || cur.rows.length) sessions.push(cur);
      cur = { header: r.text, rows: [] };
    } else {
      cur.rows.push(r);
    }
  }
  if (cur.header || cur.rows.length) sessions.push(cur);
  return sessions;
}

// 在微信开发者工具的用户数据目录里找 balloon.log，返回最新的一个
function findLog() {
  const roots = [];
  if (process.env.LOCALAPPDATA) roots.push(path.join(process.env.LOCALAPPDATA, '微信开发者工具'));
  if (process.env.APPDATA) roots.push(path.join(process.env.APPDATA, '微信开发者工具'));
  roots.push(path.join(os.homedir(), 'AppData', 'Local', '微信开发者工具'));

  const hits = [];
  const seen = new Set();
  let visited = 0;
  const MAX = 40000;

  function walk(dir, depth) {
    if (depth > 9 || visited > MAX) return;
    let entries;
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch (e) { return; }
    for (const entry of entries) {
      visited++;
      if (visited > MAX) return;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (SKIP_DIRS.has(entry.name)) continue;
        walk(full, depth + 1);
      } else if (entry.name === 'balloon.log' || entry.name === 'balloon.log.1') {
        if (seen.has(full)) continue;
        seen.add(full);
        try { hits.push({ path: full, mtime: fs.statSync(full).mtimeMs }); } catch (e) { /* 忽略 */ }
      }
    }
  }

  for (const root of roots) if (fs.existsSync(root)) walk(root, 0);
  hits.sort((a, b) => b.mtime - a.mtime);
  return hits;
}

function read(file) {
  const text = fs.readFileSync(file, 'utf8');
  const rows = [];
  for (const raw of text.split(/\r?\n/)) {
    const m = raw.match(LINE);
    if (m) rows.push({ t: parseFloat(m[1]), level: m[2], tag: m[3], text: m[4] });
    else if (raw.trim()) rows.push({ t: null, level: 'raw', tag: '-', text: raw });
  }
  return rows;
}

function count(rows, key) {
  const map = new Map();
  for (const r of rows) map.set(r[key], (map.get(r[key]) || 0) + 1);
  return [...map.entries()].sort((a, b) => b[1] - a[1]);
}

function main() {
  const opt = args(process.argv);

  if (opt.find) {
    const hits = findLog();
    if (!hits.length) {
      console.log('没找到 balloon.log。');
      console.log('可能原因：游戏还没在开发者工具里运行过，或 USER_DATA_PATH 落在别的盘。');
      process.exit(1);
    }
    hits.forEach(h => console.log(h.path));
    return;
  }

  let file = opt.file;
  if (!file) {
    const hits = findLog();
    if (!hits.length) {
      console.error('没找到 balloon.log，请先跑一次游戏，或用 node tools/logs.js <路径> 指定文件。');
      process.exit(1);
    }
    file = hits[0].path;
  }
  if (!fs.existsSync(file)) { console.error('文件不存在: ' + file); process.exit(1); }

  const all = read(file);
  const sessions = splitSessions(all);
  const picked = opt.all ? sessions : sessions.slice(-1);
  const rows = picked.reduce((acc, s) => acc.concat(s.rows), []);
  const timed = rows.filter(r => r.t !== null);
  const size = (fs.statSync(file).size / 1024).toFixed(1);

  console.log('文件    ' + file);
  console.log('大小    ' + size + ' KB，' + all.length + ' 行；运行 ' + sessions.length + ' 次' +
    (opt.all ? '，分析全部' : '，本次分析第 ' + sessions.length + ' 次（--all 看全部）'));
  if (timed.length) {
    console.log('时长    ' + timed[0].t.toFixed(2) + 's → ' + timed[timed.length - 1].t.toFixed(2) + 's');
  }

  const levels = Object.fromEntries(count(rows.filter(r => r.level !== 'raw'), 'level'));
  console.log('级别    ' + Object.keys(RANK).map(k => k + ' ' + (levels[k] || 0)).join('  |  '));
  console.log('标签    ' + count(rows.filter(r => r.level !== 'raw'), 'tag').slice(0, 10).map(([k, v]) => k + '×' + v).join(', '));

  // 状态迁移
  const states = rows.filter(r => r.tag === 'state').map(r => r.t.toFixed(1) + 's ' + r.text);
  if (states.length) console.log('状态    ' + states.join(' → '));

  // 异常
  const bad = rows.filter(r => r.level === 'error' || r.level === 'warn' || /NaN|undefined|失败/.test(r.text));
  console.log('异常    ' + (bad.length ? bad.length + ' 条' : '无'));

  if (bad.length) {
    console.log('--- 异常明细（最多 15 条）---');
    bad.slice(0, 15).forEach(r => {
      console.log((r.t === null ? '?' : r.t.toFixed(2) + 's') + ' [' + r.level + '][' + r.tag + '] ' + r.text);
    });
  }

  // 关键体检：有点击吗？有 NaN 吗？
  const inputs = rows.filter(r => r.tag === 'input').length;
  const layouts = rows.filter(r => r.tag === 'layout');
  console.log('点击    收到 ' + inputs + ' 条 input 日志');
  if (layouts.length) {
    const nan = layouts.filter(r => /NaN/.test(r.text));
    console.log('布局    ' + layouts.length + ' 次，' + (nan.length ? nan.length + ' 次含 NaN ← 会导致点击全部失效' : '无 NaN'));
  }
  if (timed.length > 3 && inputs === 0) {
    console.log('提示    没有任何 input 日志：触摸事件可能根本没进来（看 touch 相关告警）');
  }

  if (!opt.stats) {
    const min = RANK[opt.level] !== undefined ? RANK[opt.level] : RANK.info;
    let list = rows.filter(r => r.level === 'raw' || (RANK[r.level] || 0) >= min);
    if (opt.grep) list = list.filter(r => (r.tag + ' ' + r.text).includes(opt.grep));
    list = list.slice(-opt.tail);
    console.log('--- 最近 ' + list.length + ' 条（级别 ≥ ' + opt.level + (opt.grep ? '，含 "' + opt.grep + '"' : '') + '）---');
    list.forEach(r => {
      const stamp = r.t === null ? '      ' : r.t.toFixed(2).padStart(7) + 's';
      console.log(stamp + ' [' + r.level.padEnd(5) + '][' + r.tag + '] ' + r.text);
    });
  }
}

main();
