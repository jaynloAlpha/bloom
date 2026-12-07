// Deterministic balancing probe; fires aimed shots rather than deleting enemies.
const { Game } = require('../src/game/game');
const { shoot } = require('../src/game/factory');
const config = require('../src/config/game');
const priority = ['mage', 'firestorm', 'meteor', 'blizzard', 'steam', 'thousand', 'tornado', 'inferno', 'freeze', 'conduit', 'fire', 'wind', 'multi', 'electric', 'ice', 'pierce', 'blast', 'crit', 'speed', 'bounce', 'seed', 'ward', 'power', 'learn', 'glass', 'focus', 'ninja'];
for (const seed of [11, 37, 91]) {
  let state = seed;
  const game = new Game({ rng: () => { state = (state * 1664525 + 1013904223) >>> 0; return state / 4294967296; } });
  game.reset(); let frames = 0, maxEnemies = 0;
  while (frames++ < 60 * 240 && game.mode !== 'lost') {
    if (game.mode === 'upgrade') { game.choose(priority.find(id => game.run.choices.includes(id)) || game.run.choices[0]); continue; }
    if (!game.run.cooldown) {
      const targets = game.world.query('collider').filter(([, e]) => e.balloon || e.boss);
      targets.sort((a, b) => (b[1].position.y + (b[1].balloon?.ghost?.state === 'rush' ? 110 : 0)) - (a[1].position.y + (a[1].balloon?.ghost?.state === 'rush' ? 110 : 0)));
      const target = targets[0]?.[1];
      if (target) {
        let x = target.position.x, y = target.position.y;
        const flight = Math.max(0.1, (game.layout.slingY - y) / 900);
        if (target.boss) x += Math.cos(target.boss.age * 0.8) * 91 * 0.8 * flight;
        else y += (target.balloon.ghost?.state === 'rush' ? 105 : 22) * flight;
        const dx = config.sling.x - x, dy = game.layout.slingY - y + config.sling.gravity * flight * flight * 0.5;
        const length = Math.hypot(dx, dy);
        shoot(game, { x: dx / length * 96, y: dy / length * 96 });
      }
    }
    game.update(1 / 60); game.sounds = [];
    maxEnemies = Math.max(maxEnemies, game.world.query('balloon').length);
  }
  console.log(JSON.stringify({ seed, seconds: Math.round(game.run.time), mode: game.mode, bosses: game.run.bosses, level: game.run.level, lives: game.run.lives, popped: game.run.popped, shots: game.run.shots, maxEnemies }));
}
