// Only shipped, observable behaviour is described here. No placeholder cards
// enter the pool. Lv.2 opens after boss 1; three Lv.3 commitments per loadout.
const definitions = {
 mage: [
  ['星击先救压线', '优先追击下方目标', '星核改为优先追击范围内更靠近防线的目标。'],
  ['满拉星击折返', '击破后回打首敌', '满拉星击击破邻敌后，折返仍存活的原目标一次。']
 ],
 ninja: [
  ['触墙甩出影针', '每次发射限一枚', '首次触墙时，向附近敌人甩出一枚短程追踪影针；没有反弹也能触发。'],
  ['满拉击破夹击', '双刃追击另一球', '满拉首次击破气球后，两枚短程影刃夹击另一目标。与借墙共用追加预算。']
 ],
 tornado: [
  ['风散推退三球', '退散不追加伤害', '风场自然消散时，推退范围内最多三球。提前爆燃不触发。'],
  ['余风凝成风针', '消耗剩余场能量', '非接种风场消散时，把剩余燃料收束成一枚追踪风针；没有燃料则不生成。']
 ],
 inferno: [
  ['入场即点燃', '点火消耗场燃料', '每个火场立即点燃第一只尚未燃烧的入场气球，消耗原有燃料。'],
  ['余热集中厚球', '不增加火场总伤', '火场自然熄灭时，将剩余燃料集中灼击一只最厚的燃烧目标。爆燃不叠加此招。']
 ],
 freeze: [
  ['抗冻时传霜', '减速两只邻球', '命中有冻结抗性的目标时，向两只邻球传霜；不能再次冻结。每次发射限一次。'],
  ['再命中破冰', '提前解控换溅射', '直接击中已冻结气球时，提前解除冰封，向两只邻敌溅射；冻结抗性不清除。']
 ],
 conduit: [
  ['雷网补上霜火', '无霜火先救压线', '每跳优先补上未覆盖的当前霜火，没有霜火时优先压线目标；跳数和预算不变。'],
  ['独敌闭路放电', '满拉时回击一次', '满拉没有可传导邻敌时，雷网向首敌回击一次；每次发射限一次。']
 ],
 'wind-anchor': [
  ['猎物破碎换牵', '每场只转移一次', '被牵住的目标被消灭后，可牵住另一个进入风心的目标一次。'],
  ['压线牵引解围', '只推退一次', '被牵目标进入防线前120像素时，额外推退一次，不能反复抬升。']
 ],
 'wind-hunter': [
  ['追猎先救压线', '仍需真实移动', '追猎优先选择范围内最靠近防线、尚未接触的气球。'],
  ['猎物破碎跃迁', '不补燃料与寿命', '当前猎物被消灭时，风眼可跃迁到附近另一只气球一次。']
 ],
 'fire-spread': [
  ['传薪先救压线', '仍需燃烧跳板', '火场迁移时优先选择附近更靠近防线的燃烧气球。'],
  ['断薪也可接种', '每场仍只迁移一次', '找不到燃烧跳板时，可以点燃最近的未燃气球并迁移；不增加接种次数。']
 ],
 'fire-nova': [
  ['爆前贴近厚球', '蓄积后锁定爆心', '蓄积0.6秒时，爆心移到原范围内最厚目标的位置一次，仍在0.9秒爆燃。'],
  ['外缘余焰点燃', '消耗未用完燃料', '爆燃后若有余料，用它点燃外缘最多三球，不产生第二次爆炸。']
 ],
 'ice-shards': [
  ['冰针先救压线', '两针不增加数量', '碎冰生成的两枚冰针优先朝向附近更靠近防线的目标。'],
  ['冰针贯穿一球', '仍不递归碎裂', '碎冰冰针可贯穿一只额外目标，不触发新的碎冰弹。']
 ],
 'ice-thaw': [
  ['解冻幸存传霜', '只影响一只邻球', '解冻重击后目标幸存，则向最近邻球传霜，不附赠冻结。'],
  ['解冻击破追针', '只派生一枚冰针', '解冻重击击破目标时，向邻敌射出一枚短程冰针，与原发射共用追加预算。']
 ],
 'chain-relay': [
  ['断链借霜火跨接', '每次发射限一次', '雷网断链时，可以借230像素内已经燃烧或附霜的目标跨接一次。'],
  ['末跳击破回导', '仍耗次级预算', '最后一跳击破目标后，向本链仍存活的厚目标回导一次，不再次递归。']
 ],
 'chain-loop': [
  ['首敌破碎改回流', '寻找链上厚目标', '原目标消失时，闭环改回流到本链仍存活的最厚目标，不凭空丢失回流。'],
  ['满拉再闭环', '耗尽剩余追击预算', '满拉闭环后再回击存活的首敌一次，随即耗尽此弹剩余次级预算，舍弃后续爆破追击。']
 ]
};
const legacy = {
 multi: ['两翼收束追踪', '中央仍保持直射', '满拉时两翼主弹转为追踪，中央保持瞄准方向；不增加弹丸数量。'],
 pierce: ['穿尽凝成追针', '每次发射限一次', '主弹穿透耗尽时，向尚未命中的邻敌送出一枚短程追针，不再递归。回旋刃优先折返。'],
 bounce: ['借墙推退冲击', '首次碰墙后触发', '首次碰墙后的下一次直接命中，推退附近最多三球，遵守风压恢复间隔。']
};
const ports = {
 fire: [['burn'], []], ice: [['frost'], []], wind: [['gust'], []], electric: [['charge'], []],
 focus: [['string'], ['string']], crit: [['momentum'], ['momentum']],
 mage: [[], ['burn', 'frost']], ninja: [[], ['string', 'gust']],
 tornado: [['gust'], ['gust']], inferno: [['burn'], ['burn']], freeze: [['frost'], ['frost']], conduit: [['charge'], ['charge']],
 firestorm: [['burn', 'gust'], ['burn', 'gust']], thunderstorm: [['charge', 'gust'], ['charge', 'gust']],
 blizzard: [['frost'], ['frost', 'gust']], steam: [[], ['burn', 'frost']], meteor: [[], ['momentum']], thousand: [[], ['momentum']],
 mirror: [['frost'], ['frost']], frostshock: [[], ['frost', 'charge']], rekindle: [['burn'], ['burn']], starvault: [[], ['string']],
 clutch: [[], ['string']], boomerang: [[], ['gust']]
};
function attach(cards) {
 for (const u of cards) {
  const channel = ports[u.id] || (u.evolves?.length ? ports[u.evolves[0]] : null);
  if (channel) u.ports = { produce: channel[0], consume: channel[1], convert: [] };
  const lines = definitions[u.id] || (legacy[u.id] ? [legacy[u.id]] : null);
  if (!lines) continue;
  u.ranks = Array.from({ length: u.max }, () => ({ effect: { ...u.effect }, short: u.short, details: u.details }));
  for (const [a, b, text] of lines) {
   const rank = u.ranks.length + 1;
   u.ranks.push({ effect: {}, short: [a, b], details: [text, '沿用预算，不再递归派生。'], clause: `${u.id}:${rank}`, minPicks: rank === 2 ? 6 : 11, minBosses: rank === 2 ? 1 : 2 });
  }
  u.max = u.ranks.length;
 }
 return cards;
}
module.exports = { attach };
