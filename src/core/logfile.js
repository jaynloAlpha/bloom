/**
 * 日志落盘（小游戏端）
 *
 * 踩过的坑，写在这里免得以后再踩：
 *   1. 小游戏里 wx.env.USER_DATA_PATH 可能是 "http://usr"，不是文档常见的 "wxfile://usr"，
 *      直接原样用即可，不要改写成 wxfile://（实测改写后写入失败）。
 *   2. 小游戏的 FileSystemManager **没有** appendFileSync / openSync / writeSync，
 *      只有 writeFileSync 可用，所以只能"内存里维护全文 + 整文件覆盖写"。
 *   3. 目录不保证存在，mkdirSync 也不保证生效，因此对候选路径逐个做读写探测，全部失败就降级为仅内存。
 *
 * 策略：攒 4 秒或 60 条写一次，单文件上限 128KB，超了丢最早 30% 的行。
 */
const MAX_BYTES = 128 * 1024;
const FLUSH_MS = 4000;
const BATCH = 60;

function createSink() {
  let fsm = null;
  let file = '';
  let lines = [];
  let bytes = 0;
  let timer = null;
  let dirty = false;
  let disabled = false;

  function readText(p) {
    try {
      const text = fsm.readFileSync(p, 'utf8');
      return typeof text === 'string' ? text : null;
    } catch (e) { return null; }
  }

  function canWrite(p) {
    try { fsm.writeFileSync(p, ''); return true; } catch (e) { return false; }
  }

  (function init() {
    try {
      if (typeof wx === 'undefined' || !wx.getFileSystemManager || !wx.env || !wx.env.USER_DATA_PATH) return;
      fsm = wx.getFileSystemManager();
      const root = wx.env.USER_DATA_PATH;
      try { fsm.mkdirSync(root + '/logs', true); } catch (e) { /* 有就用，没有就走根目录 */ }

      const candidates = [root + '/logs/balloon.log', root + '/balloon.log'];
      for (let i = 0; i < candidates.length; i++) {
        const p = candidates[i];
        const existing = readText(p);
        if (existing !== null || canWrite(p)) {
          file = p;
          if (existing) {
            lines = existing.split('\n').filter(Boolean);
            bytes = existing.length;
          }
          return;
        }
      }
      fsm = null;   // 都不可用，降级为仅内存
    } catch (e) {
      fsm = null;
    }
  })();

  function trim() {
    if (bytes <= MAX_BYTES) return;
    const drop = Math.floor(lines.length * 0.3);
    lines = lines.slice(drop);
    lines.unshift('…（超出 128KB，已丢弃最早 ' + drop + ' 行）');
    bytes = lines.reduce(function (sum, l) { return sum + l.length + 1; }, 0);
  }

  function flush() {
    if (!fsm || disabled || !dirty) return;
    try {
      trim();
      fsm.writeFileSync(file, lines.join('\n') + '\n');
      dirty = false;
    } catch (e) {
      disabled = true;   // 写失败就停掉，别每帧重试拖慢主循环
    }
  }

  function schedule() {
    if (timer || !fsm) return;
    timer = setTimeout(function () { timer = null; flush(); }, FLUSH_MS);
  }

  return {
    get ready() { return !!fsm && !disabled; },
    get path() { return file; },
    get bytes() { return bytes; },

    write(line) {
      if (!fsm || disabled) return;
      lines.push(line);
      bytes += line.length + 1;
      dirty = true;
      if (lines.length % BATCH === 0) flush();
      else schedule();
    },

    flush: flush,

    reset() {
      lines = [];
      bytes = 0;
      dirty = true;
      flush();
    }
  };
}

module.exports = { createSink: createSink, MAX_BYTES: MAX_BYTES };
