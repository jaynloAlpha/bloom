const test = require('node:test');
const assert = require('node:assert/strict');
const log = require('../src/core/log');

test('日志按级别输出到 console，但环形缓冲保留全部级别', () => {
  const out = [];
  const backup = { log: console.log, warn: console.warn, error: console.error };
  console.log = (...a) => out.push(a.join(' '));
  console.warn = (...a) => out.push(a.join(' '));
  console.error = (...a) => out.push(a.join(' '));
  try {
    log.setLevel('warn');
    log.clear();
    log.debug('t', 'debug-line');
    log.info('t', 'info-line');
    log.warn('t', 'warn-line');
    log.error('t', 'error-line');
  } finally {
    console.log = backup.log;
    console.warn = backup.warn;
    console.error = backup.error;
  }
  assert.equal(out.length, 2, '只有 warn 和 error 应该输出');
  assert.equal(log.last(10).length, 4, '缓冲应记录全部 4 条');
  assert.match(log.dump(), /debug-line/, 'dump 应包含被过滤的 debug 日志');
});

test('模式切换与级别查询', () => {
  log.setMode('release');
  assert.equal(log.isDev(), false);
  log.setMode('dev');
  assert.equal(log.isDev(), true);
  log.setLevel('error');
  assert.equal(log.level, 'error');
});

test('非法尺寸不会污染布局计算（NaN 回归）', () => {  const { Renderer } = require('../src/render/renderer');
  const ctx = new Proxy({}, {
    get: (t, k) => (k in t ? t[k] : () => ({})),
    set: (t, k, v) => { t[k] = v; return true; }
  });
  const renderer = new Renderer({ width: 0, height: 0, getContext: () => ctx });
  renderer.resize({ width: NaN, height: undefined, top: NaN, bottom: NaN, dpr: NaN });

  assert.ok(isFinite(renderer.scale) && renderer.scale > 0, 'scale 必须是有限正数');
  assert.ok(isFinite(renderer.offsetX), 'offsetX 必须有限');
  assert.ok(isFinite(renderer.offsetY), 'offsetY 必须有限');
  assert.ok(isFinite(renderer.canvas.width) && renderer.canvas.width > 0, 'canvas 宽度必须有效');
});

test('文件 sink 在没有 wx 的环境里安全降级为 no-op', () => {
  const { createSink } = require('../src/core/logfile');
  const sink = createSink();
  assert.equal(sink.ready, false, 'Node 环境没有 FileSystemManager，应不可用');
  assert.equal(sink.path, '');
  assert.doesNotThrow(() => { sink.write('x'); sink.flush(); sink.reset(); });
  assert.equal(sink.bytes, 0);
});
