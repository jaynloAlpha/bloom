const { width: worldWidth, sling } = require('../config/game');
const finite = (value, fallback) => typeof value === 'number' && isFinite(value) ? value : fallback;
const inset = (value, extent, limit) => Math.max(0, Math.min(extent * limit, finite(value, 0)));

// Window units (WeChat logical pixels / browser CSS pixels), never panel pixels
// or model names. One transform drives the drawing, hit tests and bow gestures.
function viewport(info = {}) {
  const width = Math.max(1, finite(info.width, 390));
  const height = Math.max(1, finite(info.height, 844));
  const safe = { top: inset(info.top, height, .2), bottom: inset(info.bottom, height, .15),
    left: inset(info.left, width, .15), right: inset(info.right, width, .15) };
  const usableWidth = width - safe.left - safe.right;
  const usableHeight = height - safe.top - safe.bottom;
  // 600 is the smallest fully laid-out combat/menu height. The previous 760
  // tablet floor shrank the actors and left unnecessarily wide side margins.
  const scale = Math.min(usableWidth / worldWidth, usableHeight / 600);
  const logicalHeight = Math.max(600, usableHeight / scale);
  const requestedDpr = finite(info.dpr, 1) > 0 ? finite(info.dpr, 1) : 1;
  const dpr = Math.min(requestedDpr, 2, Math.sqrt(1600000 / (width * height)));
  return { width, height, safe, scale, logicalHeight, dpr,
    offsetX: safe.left + (usableWidth - worldWidth * scale) / 2, offsetY: safe.top,
    stageWidth: worldWidth * scale, stageHeight: usableHeight,
    // Decorative art fills the entire window vertically; interaction remains
    // inside safe bounds. Wide tablets retain their black side margins.
    backgroundY: -safe.top / scale, backgroundHeight: height / scale,
    pullGain: Math.max(1.35, sling.maxPull * scale / 64) };
}

// safeArea is screen-relative, whereas canvas input is window-relative. Window
// origins are optional on older hosts; intersect rather than reserve the whole
// distance to the screen edge in a split or floating window.
function windowInsets(info, width, height) {
  const x = finite(info.screenLeft, 0), y = finite(info.screenTop, 0), safe = info.safeArea || {};
  return {
    top: inset(finite(safe.top, y) - y, height, .2),
    bottom: inset(height - (finite(safe.bottom, y + height) - y), height, .15),
    left: inset(finite(safe.left, x) - x, width, .15),
    right: inset(width - (finite(safe.right, x + width) - x), width, .15)
  };
}
module.exports = { viewport, windowInsets };
