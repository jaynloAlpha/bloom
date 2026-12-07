// 只影响表现；不改变弹丸碰撞尺寸、伤害或 build 数值。
module.exports = {
  sling: { forkWidth: 146, forkRise: 27, jointDrop: 66, gripWidth: 40, grabRadius: 78 },
  projectile: { loadedRadius: 16, flyingRadius: 6, maxSatellites: 12, trailLength: 26 },
  orbits: {
    power:  { shape: 'ember', speed: 1.7, tilt: -0.4 },
    multi:  { shape: 'pearl', speed: 2.1, tilt: 0.3 },
    pierce: { shape: 'needle', speed: -1.9, tilt: -0.8 },
    bounce: { shape: 'square', speed: 1.5, tilt: 0.8 },
    blast:  { shape: 'spark', speed: -1.4, tilt: -0.2 },
    crit:   { shape: 'star', speed: 2.3, tilt: 0.5 },
    learn:  { shape: 'leaf', speed: -1.2, tilt: -0.6 },
    speed:  { shape: 'comet', speed: 2.8, tilt: 0.15 }
  }
};
