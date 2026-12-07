/**
 * 分级日志
 *
 * 模式：
 *   dev     —— 开发者工具 / 体验版。默认 debug 级，关键路径全部打印。
 *   release —— 正式版。默认 error 级，只打错误，其余记录进环形缓冲不输出。
 *
 * 级别：silent < error < warn < info < debug < trace
 *
 * 排查线上问题时不用重新发版，在真机上执行一次即可临场开日志：
 *   wx.setStorageSync('balloon-build:log', 'trace')   // 重进游戏生效
 *   wx.setStorageSync('balloon-build:log', '')        // 恢复默认
 *
 * 运行中导出最近日志（开发者工具 Console 里直接输入）：
 *   __log.dump()
 */
const build = require('../config/build');

const LEVELS = { silent: 0, error: 1, warn: 2, info: 3, debug: 4, trace: 5 };
const NAMES = ['silent', 'error', 'warn', 'info', 'debug', 'trace'];
const OVERRIDE_KEY = 'balloon-build:log';
const BUFFER_MAX = 300;

const fileSink = require('./logfile').createSink();
const buffer = [];
const timers = {};
const t0 = Date.now();

let mode = 'release';
let level = LEVELS.error;
let fileLevel = LEVELS.warn;   // 落盘级别：dev 全量，release 只留 warn 及以上

/* ---------------- 环境探测 ---------------- */

function safeWx() {
  return typeof wx !== 'undefined' ? wx : null;
}

function envVersion() {
  const w = safeWx();
  if (w && w.getAccountInfoSync) {
    try {
      const info = w.getAccountInfoSync();
      if (info && info.miniProgram && info.miniProgram.envVersion) return info.miniProgram.envVersion;
    } catch (e) { /* 老基础库 */ }
  }
  return 'develop';
}

function decideMode() {
  if (build.mode === 'dev' || build.mode === 'release') return build.mode;
  if (!safeWx()) return 'release';            // Node 环境（测试/构建脚本）默认安静
  return envVersion() === 'release' ? 'release' : 'dev';
}

function decideOverride() {
  const w = safeWx();
  if (w && w.getStorageSync) {
    try {
      const v = w.getStorageSync(OVERRIDE_KEY);
      if (typeof v === 'string' && LEVELS[v] !== undefined) return v;
    } catch (e) { /* 忽略 */ }
  }
  // Node 下方便调试：BALLOON_LOG_LEVEL=trace npm test
  const env = typeof process !== 'undefined' && process.env ? process.env.BALLOON_LOG_LEVEL : '';
  if (env && LEVELS[env] !== undefined) return env;
  return null;
}

/* ---------------- 输出 ---------------- */

function fmt(v) {
  if (typeof v === 'string') return v;
  if (typeof v === 'number' || typeof v === 'boolean' || v == null) return String(v);
  if (v instanceof Error) return v.message;
  try { return JSON.stringify(v); } catch (e) { return String(v); }
}

function emit(name, tag, args) {
  const rec = { t: Date.now() - t0, level: name, tag: tag, text: args.map(fmt).join(' ') };
  buffer.push(rec);
  if (buffer.length > BUFFER_MAX) buffer.shift();

  // 落盘（与屏幕输出解耦：界面不再打印调试信息，日志只进文件和 Console）
  // 注意方向：fileLevel 是"最多记录到多啰嗦"，所以是 <= ；写反了会把 info 全吞掉。
  if (LEVELS[name] <= fileLevel && fileSink.ready) {
    fileSink.write((rec.t / 1000).toFixed(2) + 's [' + name + '][' + tag + '] ' + rec.text);
  }

  if (LEVELS[name] > level) return;

  const line = (rec.t / 1000).toFixed(2) + 's [' + tag + ']';
  const fn = name === 'error' ? 'error' : (name === 'warn' ? 'warn' : 'log');
  try {
    (console[fn] || console.log).call(console, line, ...args);
  } catch (e) { /* 忽略 */ }
}

/* ---------------- 对外接口 ---------------- */

const log = {
  LEVELS: LEVELS,

  init() {
    mode = decideMode();
    const override = decideOverride();
    level = LEVELS[override || (mode === 'dev' ? 'debug' : 'error')];
    // 落盘跟着覆盖走：设了 trace 就一并落 trace，方便真机排查
    fileLevel = LEVELS[override || (mode === 'dev' ? 'debug' : 'warn')];

    // 开机分隔线，方便在文件里切分每次运行
    if (fileSink.ready) {
      fileSink.write('');
      fileSink.write('===== boot ' + new Date().toISOString() +
        ' mode=' + mode + ' level=' + NAMES[level] + ' =====');
    }
    return log;
  },

  get mode() { return mode; },
  get level() { return NAMES[level]; },
  get file() { return fileSink.path; },
  isDev() { return mode === 'dev'; },
  canDebug() { return level >= LEVELS.debug; },
  canTrace() { return level >= LEVELS.trace; },

  setMode(m) { mode = m === 'dev' ? 'dev' : 'release'; return log; },
  setLevel(name) {
    if (LEVELS[name] !== undefined) level = LEVELS[name];
    return log;
  },

  trace(tag) { emit('trace', tag, Array.prototype.slice.call(arguments, 1)); },
  debug(tag) { emit('debug', tag, Array.prototype.slice.call(arguments, 1)); },
  info(tag) { emit('info', tag, Array.prototype.slice.call(arguments, 1)); },
  warn(tag) { emit('warn', tag, Array.prototype.slice.call(arguments, 1)); },
  error(tag) { emit('error', tag, Array.prototype.slice.call(arguments, 1)); },

  // 计时：log.time('boot') ... log.timeEnd('boot')
  time(key) { timers[key] = Date.now(); },
  timeEnd(key) {
    const spent = Date.now() - (timers[key] || Date.now());
    delete timers[key];
    emit('debug', 'perf', [key + ' ' + spent + 'ms']);
    return spent;
  },

  // 最近 n 条（不受级别限制，release 下也能取）
  last(n) { return buffer.slice(-(n || 10)); },
  dump() {
    return buffer.map(function (r) {
      return (r.t / 1000).toFixed(2) + 's [' + r.level + '][' + r.tag + '] ' + r.text;
    }).join('\n');
  },
  clear() { buffer.length = 0; },

  // ---- 落盘相关 ----
  flush() { fileSink.flush(); return log; },
  resetFile() { fileSink.reset(); return log; },
  get fileBytes() { return fileSink.bytes; },

  /**
   * 真机上把日志塞进剪贴板，方便贴给排查者（不会在游戏界面上显示任何东西）。
   * 用法：在调试器 Console 里 __log.toClipboard()
   */
  toClipboard() {
    try {
      if (typeof wx !== 'undefined' && wx.setClipboardData) {
        log.flush();
        wx.setClipboardData({ data: log.dump() });
        return true;
      }
    } catch (e) { /* 忽略 */ }
    return false;
  }
};

log.init();

// 挂到全局，方便在调试器 Console 里 __log.dump() / __log.file
// （小游戏里 GameGlobal 不一定存在，globalThis 更可靠，两个都挂）
try {
  if (typeof GameGlobal !== 'undefined') GameGlobal.__log = log;
  if (typeof globalThis !== 'undefined') globalThis.__log = log;
} catch (e) { /* 忽略 */ }

module.exports = log;
