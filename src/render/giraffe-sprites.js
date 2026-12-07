const log = require('../core/log');

// One shared transparent sheet. The components are sampled directly, without
// per-frame canvas allocation or re-encoding the generated illustration.
class GiraffeSprites {
  constructor(createImage) {
    this.ready = false;
    if (!createImage) return;
    try {
      this.image = createImage();
      this.image.onload = () => { this.ready = true; };
      this.image.onerror = () => { this.ready = false; log.warn('art', '长颈鹿部件加载失败'); };
      this.image.src = 'assets/sprites/giraffe-parts-v2.png';
    } catch (_) { /* Vector silhouette remains available on old clients. */ }
  }
  draw(c, part) {
    if (!this.ready) return false;
    try {
      if (part === 'body') c.drawImage(this.image, 12, 8, 910, 872, -56, -2, 112, 107);
      else c.drawImage(this.image, 958, 75, 816, 737, -38, -43, 84, 76);
      return true;
    } catch (_) { this.ready = false; return false; }
  }
}
module.exports = { GiraffeSprites };
