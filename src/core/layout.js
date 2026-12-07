const config = require('../config/game');
function createLayout(height = config.height) {
  // Keep the hand at the bottom, but move the pull pouch away from system gestures.
  const slingY = height - (config.height - config.sling.y);
  const dangerY = slingY - (config.sling.y - config.run.dangerY);
  return { height, slingY, dangerY };
}
module.exports = { createLayout };
