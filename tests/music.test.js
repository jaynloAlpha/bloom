const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs');
const { MusicBus } = require('../src/audio/music');
const { Game } = require('../src/game/game');
const tracks = require('../src/config/music');

function fixture() {
  const players = [];
  const platform = { createSound() {
    const sound = { volume: 0, plays: 0, pauses: 0, currentTime: 0,
      play() { this.plays++; }, pause() { this.pauses++; }, destroy() { this.dead = true; },
      onCanplay(fn) { this.ready = fn; }, onError(fn) { this.error = fn; }, onEnded(fn) { this.ended = fn; } };
    players.push(sound); return sound;
  } };
  const bus = new MusicBus(platform), game = new Game(); game.reset(); bus.ready = true; bus.unlock();
  const step = (now, duration = .5) => { for (let t = now; t < now + duration; t += .05) { bus.update(game,t); for (const sound of players) if (!sound.dead) sound.ready(); } };
  return { bus, game, players, step };
}

test('音乐独立压缩分包小于650KiB，源母版及解码工具不进入运行目录', () => {
  let bytes = 0;
  for (const spec of Object.values(tracks)) { bytes += fs.statSync(spec.src).size; assert.ok(spec.src.startsWith('music/')); }
  assert.ok(bytes < 650*1024); assert.ok(tracks.victory.duration < 9);
  assert.equal(Object.values(tracks).filter(t => t.loop).length,3);
});

test('构造不触发下载，弱网失败只退避重试，不创建播放器或阻塞游戏', async () => {
  let loads = 0;
  const bus = new MusicBus({createSound(){throw new Error('not reached');},prepareMusic(){loads++;return Promise.reject(new Error('offline'));}});
  assert.equal(loads,0); bus.prefetch(0); bus.update(new Game(),0);
  for(let i=0;i<5;i++)await Promise.resolve(); assert.equal(loads,1); assert.equal(bus.ready,false);
  bus.prefetch(14); await Promise.resolve(); assert.equal(loads,1);
  bus.prefetch(16); await Promise.resolve(); assert.equal(loads,2); assert.equal(bus.slots.length,0);
});

test('未触摸不播放，长曲使用媒体播放器而非WebAudio解码；同场景不反复创建或play', () => {
  const {bus,game,players,step}=fixture(); bus.unlocked=false; step(0); assert.equal(players.length,0);
  bus.unlock(); step(1,3); assert.equal(players.length,1); assert.equal(players[0].plays,1); assert.ok(players[0].volume>.3);
});

test('密集波次稳定一秒后渐变，Boss预警立即切换，交替时最多两路', () => {
  const {bus,game,players,step}=fixture(); step(0,2); const first=players[0];
  game.run.time=31; step(2,.5); assert.equal(bus.desired,'flow');
  step(3,2); assert.equal(bus.current.id,'pressure'); assert.ok(first.dead);
  for(let i=0;i<8;i++) { game.run.bossWarning=i%2===0; game.run.time=i%2?13:31; step(6+i*2,2); assert.ok(players.filter(s=>!s.dead).length<=2); }
});

test('新曲慢加载时保留旧曲；过期canplay不能播放旧Boss；错误不会每帧重试', () => {
  const {bus,game,players,step}=fixture(); step(0,2); game.run.bossWarning=true; bus.update(game,3);
  const late=players.at(-1); assert.equal(bus.current.id,'flow'); assert.equal(players[0].pauses,0);
  game.run.bossWarning=false; game.run.time=13; bus.update(game,5); bus.update(game,6.1);
  late.ready(); assert.equal(late.plays,0);
  game.run.bossWarning=true; bus.update(game,7); late.error(); const count=players.length;
  for(let i=0;i<40;i++)bus.update(game,7+i*.05); assert.equal(players.length,count);
});

test('胜利只播放一次，下一幕不等待音乐；暂停后台保留位置，重开不补播旧胜利', () => {
  const {bus,game,players,step}=fixture(); step(0,2); game.run.bosses=1; step(2,1);
  const victory=players.find(s=>s.src===tracks.victory.src); assert.equal(victory.plays,1); assert.equal(bus.desired,'victory');
  game.mode='paused'; bus.update(game,3); assert.equal(victory.pauses,1); victory.currentTime=1;
  bus.suspend(); bus.show(); game.mode='running'; step(100,1); assert.equal(victory.currentTime,1); assert.equal(bus.desired,'victory');
  assert.equal(victory.plays,2); step(101,1); assert.equal(victory.plays,2);
  game.reset(); step(102,1); assert.equal(bus.current.id,'flow'); assert.ok(victory.dead);
});

test('蓄力、扣血、升级平滑压低音乐；静音、后台和失败不遗留声音', () => {
  const {bus,game,players,step}=fixture(); step(0,2); const sound=players[0],base=sound.volume;
  game.aim={x:0,y:70}; step(2,1); assert.ok(sound.volume<base*.8);
  game.mode='upgrade'; step(3,1); assert.ok(sound.volume<base*.5);
  bus.setMuted(true); const count=sound.plays; step(4); assert.equal(sound.plays,count);
  bus.setMuted(false); game.mode='running'; step(5); assert.equal(sound.plays,count+1);
  bus.suspend(); step(6); assert.equal(sound.plays,count+1);
  bus.show(); game.mode='lost'; step(7); assert.equal(bus.slots.length,0); assert.ok(sound.dead);
});

test('浏览器自动播放拒绝等待下一次触摸，不进行逐帧play重试', async () => {
  const {bus,game,players}=fixture(); bus.update(game,0); const sound=players[0];
  sound.play=function(){this.plays++;return Promise.reject({name:'NotAllowedError'});}; sound.ready();
  for(let i=0;i<5;i++)await Promise.resolve();
  for(let i=0;i<60;i++)bus.update(game,1+i/60); assert.equal(sound.plays,1);
  bus.unlock(); bus.update(game,3); assert.equal(sound.plays,2);
});

test('返回普通战斗继续原位置，未播放的过期加载不会覆盖保存的进度', () => {
  const {bus,game,players,step}=fixture(); step(0,2); players[0].currentTime=11;
  game.run.time=31; step(2,3); assert.equal(bus.positions.flow,11);
  game.run.time=13; bus.update(game,6); bus.update(game,7.1);
  const restored=players.at(-1); restored.ready(); assert.equal(restored.currentTime,11);
  step(7.2,2); assert.equal(bus.current.id,'flow'); assert.equal(restored.plays,1);
});
