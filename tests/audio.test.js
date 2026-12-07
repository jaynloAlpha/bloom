const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { AudioBus } = require('../src/audio/bus');
const sounds = require('../src/config/sounds');

function audio() {
  let created = 0, stopped = 0;
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, cancelScheduledValues() {}, setTargetAtTime() {} });
  const ctx = { currentTime: 0, destination: {}, resume: () => Promise.resolve(), suspend: () => Promise.resolve(),
    createGain: () => ({ gain: param(), connect() {}, disconnect() {} }),
    createBufferSource: () => ({ playbackRate: param(), connect() {}, disconnect() {}, start() { created++; }, stop() { stopped++; } }) };
  const bus = new AudioBus({ createAudioContext: () => ctx }); bus.unlock();
  for (const id of Object.keys(sounds)) bus.buffers[id] = {};
  const game = { suspended: false, mode: 'running', aim: null, sounds: [] };
  return { bus, game, counts: () => ({ created, stopped }) };
}

test('音效首次解码最多两路并行，回调与Promise同时完成不重复释放额度',async()=>{
 const callbacks=[];let concurrent=0,peak=0;
 const bus=new AudioBus({readAudio:()=>Promise.resolve(new ArrayBuffer(8)),createAudioContext:()=>({destination:{},createBufferSource(){},createGain:()=>({gain:{value:0},connect(){}}),decodeAudioData(bytes,done){concurrent++;peak=Math.max(peak,concurrent);let resolve;const promise=new Promise(r=>resolve=r);callbacks.push(()=>{concurrent--;done({});resolve({});});return promise;}})});
 bus.unlock();for(let i=0;i<10;i++)await Promise.resolve();assert.equal(callbacks.length,2);
 for(let step=0;step<30;step++){const finish=callbacks.shift();if(finish)finish();for(let i=0;i<4;i++)await Promise.resolve();}
 assert.equal(peak,2);assert.equal(concurrent,0);assert.equal(Object.keys(bus.buffers).length,Object.keys(sounds).length);
});
test('密集击破只触发一个短音效，关键预警可抢占低优先级，最多六路', () => {
  const { bus, game } = audio();
  game.sounds = Array.from({ length: 20 }, () => ({ id: 'pop' })); bus.update(game, 1);
  assert.equal(bus.voices.length, 1);
  game.sounds = Array.from({ length: 20 }, () => ({ id: 'pop' })); bus.update(game, 1.03);
  assert.equal(bus.voices.length, 1);
  for (let i = 0; i < 8; i++) { bus.now = 2 + i; bus.play('choose'); }
  assert.ok(bus.voices.length <= 6);
  const warning = bus.play('boss_warning'); assert.ok(warning);
  assert.ok(bus.voices.length <= 6);
});
test('蓄力只创建一个循环声，满拉有滞回提示，取消/静音/后台会清理', () => {
  const { bus, game, counts } = audio(); game.aim = { x: 0, y: 50 };
  for (let i = 0; i < 60; i++) bus.update(game, i / 60);
  assert.equal(counts().created, 1); assert.ok(bus.charge.loop);
  game.aim.y = 90; bus.update(game, 2); const n = counts().created;
  game.aim.y = 85; bus.update(game, 2.2); game.aim.y = 90; bus.update(game, 2.4);
  assert.equal(counts().created, n);
  bus.setMuted(true); assert.equal(bus.charge, null); assert.equal(bus.voices.length, 0);
  bus.setMuted(false); game.aim.y = 40; bus.update(game, 3); assert.ok(bus.charge);
  bus.suspend(); assert.equal(bus.charge, null); assert.equal(bus.voices.length, 0);
  game.suspended = true; game.sounds = [{ id: 'release' }]; bus.update(game, 4);
  assert.equal(game.sounds.length, 0); assert.equal(bus.voices.length, 0);
});
test('扣血声能抢占六路Boss受击声，失败声又能优先于扣血声', () => {
  const {bus}=audio();
  for(let i=0;i<6;i++){bus.now=i;assert.ok(bus.play('boss_hit'));}
  assert.equal(bus.voices.length,6);assert.ok(bus.play('life_lost'));assert.ok(bus.play('game_over'));
  assert.equal(bus.voices.length,6);assert.ok(bus.voices.some(v=>v.id==='life_lost')&&bus.voices.some(v=>v.id==='game_over'));
});
test('未解锁/未解码不补播旧声音，轻中满拉选择不同弹响', () => {
  const { bus, game } = audio();
  bus.unlocked = false; assert.equal(bus.play('release_mid'), null); bus.unlocked = true;
  delete bus.buffers.pop_1; assert.equal(bus.play('pop_1'), null);
  assert.equal(bus.voices.length, 0); bus.buffers.pop_1 = {}; assert.equal(bus.voices.length, 0);
  for (const [strength, id] of [[0.3, 'release_soft'], [0.6, 'release_mid'], [1, 'release_full']]) {
    game.sounds = [{ id: 'release', strength }]; bus.update(game, strength * 10);
    assert.equal(bus.voices.at(-1).id, id);
  }
});
test('发布 WAV 为短 44.1kHz 单声道16位，无削波，循环接缝连续', () => {
  for (const [id, spec] of Object.entries(sounds)) {
    const buffer = fs.readFileSync(path.join(__dirname, '..', spec.src));
    assert.equal(buffer.toString('ascii', 0, 4), 'RIFF'); assert.equal(buffer.readUInt32LE(24), 44100);
    assert.equal(buffer.readUInt16LE(22), 1); assert.equal(buffer.readUInt16LE(34), 16);
    let peak = 0; for (let i = 44; i < buffer.length; i += 2) peak = Math.max(peak, Math.abs(buffer.readInt16LE(i)));
    assert.ok(peak > 1000 && peak <= 16400); assert.ok(spec.duration < 3);
    if (id === 'charge_loop') assert.ok(Math.abs(buffer.readInt16LE(44) - buffer.readInt16LE(buffer.length - 2)) < 1200);
    else { assert.equal(buffer.readInt16LE(44), 0); assert.equal(buffer.readInt16LE(buffer.length - 2), 0); }
  }
});

test('入袋轻响去重和限频，危险提示同帧让位且不能挤掉战斗声音',()=>{
 const {bus,game}=audio();game.sounds=Array.from({length:15},()=>({id:'coin_collect'}));bus.update(game,1);assert.equal(bus.voices.filter(v=>v.id==='coin_collect').length,1);game.sounds=[{id:'coin_collect'}];bus.update(game,1.15);assert.equal(bus.voices.length,1);
 const next=audio();next.game.sounds=[{id:'coin_collect'},{id:'life_lost'}];next.bus.update(next.game,2);assert.ok(next.bus.voices.some(v=>v.id==='life_lost'));assert.ok(!next.bus.voices.some(v=>v.id==='coin_collect'));
 assert.ok(sounds.coin_collect.gain<sounds.pop_1.gain);assert.equal(sounds.coin_collect.priority,0);
});
