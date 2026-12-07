const manifests = require('../config/fx-atlases');
const log = require('../core/log');

// Four shared textures, loaded once. Playback uses simulation time and allocates
// no canvases or entities per frame; pausing also pauses the animation.
class FxAtlas {
  constructor(createImage) {
    this.entries = {};
    if (!createImage) return;
    for (const id of Object.keys(manifests)) {
      const entry = this.entries[id] = { manifest: manifests[id], ready: false };
      try {
        entry.image = createImage();
        entry.image.onload = () => { entry.ready = true; };
        entry.image.onerror = () => { entry.ready = false; log.warn('art', '特效纹理加载失败', id); };
        entry.image.src = entry.manifest.image;
      } catch (_) { log.warn('art', '特效纹理不可用', id); }
    }
  }
  ready(id) { return !!(this.entries[id] && this.entries[id].ready); }
  draw(ctx, id, seconds, x, y, width, height = width) {
    const entry = this.entries[id];
    if (!entry || !entry.ready || !Number.isFinite(seconds)) return false;
    const m = entry.manifest, count = m.frames.length;
    let index = Math.max(0, Math.floor(seconds * m.fps));
    if (!m.loop && index >= count) return true;
    index = m.loop ? index % count : index;
    const r = m.frames[index].rect;
    try {
      ctx.drawImage(entry.image, r.x, r.y, r.w, r.h,
        x - width * m.pivot.x, y - height * m.pivot.y, width, height);
      return true;
    } catch (_) { entry.ready = false; return false; }
  }
}
module.exports = { FxAtlas };
