// 逻辑坐标统一为 390 × 844；时间单位秒，速度单位逻辑像素/秒。
module.exports = {
  width: 390, height: 844, step: 1 / 120, maxFrame: 0.05,
  sling: { x: 195, y: 706, maxPull: 96, minPull: 12, speed: 10.5, gravity: 220, cooldown: 0.42 },
  run: { lives: 5, dangerY: 696 },
  stream: { top: 64, spawnY: 42, maxCount: 42, fallRate: 0.85, baseSpeed: 18, maxSpeed: 34, firstBoss: 72, bossInterval: 90, warning: 3.5, ghostAfter: 14, ghostLimit: 2, ghostTell: 0.7, ghostRushSpeed: 105 },
  player: { damage: 1, projectiles: 1, pierce: 0, bounce: 0, blast: 0, crit: 0, xpMultiplier: 1, speedMultiplier: 1,
    mage: 0, ninja: 0, fire: 0, ice: 0, wind: 0, electric: 0, tornado: 0, inferno: 0, freeze: 0, conduit: 0,
    ward: 0, glass: 0, focus: 0, seed: 0, firestorm: 0, blizzard: 0, steam: 0, meteor: 0, thousand: 0,
    boomerang:0,mirror:0,thunderstorm:0,frostshock:0,rekindle:0,starvault:0,clutch:0,
    ...Object.fromEntries([...require('./build-branches'),...require('./build-surprises'),...require('./build-expansion')].flatMap(u=>Object.keys(u.effect)).map(id=>[id,0])) },
  // Keep the first four ability choices quick; later costs grow quadratically.
  xp: { base: 6, perLevel: 4, quadraticFrom: 4, quadratic: 1.25 },
  limits: { projectiles: 80, particles: 120, feedback: 20, pulses: 24, sounds: 48, fields: 4 },
  storageKey: 'balloon-build:record:v1'
};
