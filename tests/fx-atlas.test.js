const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { FxAtlas } = require('../src/render/fx-atlas');
const manifests = require('../src/config/fx-atlases');

test('纹理就绪后才绘制；循环、停顿和一次性动画遵循同一时钟', () => {
  const images = [], calls = [];
  const fx = new FxAtlas(() => { const image = {}; images.push(image); return image; });
  const ctx = { drawImage: (...args) => calls.push(args) };
  assert.equal(images.length, 4);
  assert.equal(fx.draw(ctx, 'golden_orbit_front', 0, 0, 0, 80), false);
  images.forEach(i => i.onload());
  fx.draw(ctx, 'golden_orbit_front', 0.125, 10, 20, 80);
  const first = calls.at(-1);
  fx.draw(ctx, 'golden_orbit_front', 1.125, 10, 20, 80);
  assert.deepEqual(calls.at(-1), first);
  fx.draw(ctx, 'golden_orbit_front', 1.125, 10, 20, 80);
  assert.deepEqual(calls.at(-1), first);
  const before = calls.length;
  assert.equal(fx.draw(ctx, 'balloon_pop', 0.4, 0, 0, 80), true);
  assert.equal(calls.length, before);
  assert.equal(fx.draw(ctx, 'balloon_pop', NaN, 0, 0, 80), false);
  images[0].onerror();
  assert.equal(fx.draw(ctx, 'golden_orbit_back', 0, 0, 0, 80), false);
  assert.equal(images.length, 4);
});

test('发布的透明 PNG 图集尺寸与裁剪元数据一致，末帧不越界', () => {
  for (const m of Object.values(manifests)) {
    const png = fs.readFileSync(path.join(__dirname, '..', m.image));
    assert.equal(png.toString('hex', 0, 8), '89504e470d0a1a0a');
    assert.equal(png.readUInt32BE(16), m.size.w);
    assert.equal(png.readUInt32BE(20), m.size.h);
    assert.equal(png[25], 6); // PNG color type: RGBA
    for (const {rect: r} of m.frames) {
      assert.ok(r.x >= m.padding && r.y >= m.padding);
      assert.ok(r.x + r.w + m.padding <= m.size.w && r.y + r.h + m.padding <= m.size.h);
    }
  }
});
