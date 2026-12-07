// 依据反应/操作能力选择，不把年龄绑定到档位。会话中保留选择，暂停时可调。
const modes = [
  { id: 'companion', name: '陪伴', color: '#78966A', speed: 0.32, count: 0.45, interval: 1.6, cap: 8, radius: 27,
    ghostLimit: 1, ghostSpeed: 35, ghostTell: 1.6, ghostAfter: 38, bossTempo: 0.6, bossHp: 0.55, bossCount: 0.45, bossEscape: 150, escapeLoss: 1,
    shieldHits: 2, shieldCharge: 0.6, pullPower: 4, minPull: 5, firstBoss:24,bossInterval:30, caption: '幼儿护航 · 短拉助瞄 · 保留最后一心' },
  { id: 'relaxed', name: '悠闲', color: '#668F8C', speed: 0.58, count: 0.68, interval: 1.3, cap: 16, radius: 24,
    ghostLimit: 1, ghostSpeed: 62, ghostTell: 1.1, ghostAfter: 24, bossTempo: 0.78, bossHp: 0.75, bossCount: 0.65, bossEscape: 220, escapeLoss: 1,
    shieldHits: 4, shieldCharge: 0.78, pullPower: 1.2, minPull: 10, caption: '舒缓节奏 · 更多反应时间' },
  { id: 'standard', name: '标准', color: '#B48C49', speed: .95, count: .9, interval: 1, cap: 36, radius: 21,
    ghostLimit: 2, ghostSpeed: 105, ghostTell: 0.7, ghostAfter: 14, bossTempo: 1, bossHp: .95, bossCount: 0.65, bossEscape: 210, escapeLoss: 2,
    shieldHits: 6, shieldCharge: 0.88, pullPower: 1, minPull: 12, caption: '均衡压力 · 完整构筑体验' },
  { id: 'challenge', name: '挑战', color: '#AF7257', speed: 1.25, count: 1.05, interval: 1, cap: 39, radius: 21,
    ghostLimit: 2, ghostSpeed: 138, ghostTell: 0.6, ghostAfter: 14, bossTempo: 1.18, bossHp: 1.45, bossCount: 0.91, bossEscape: 200, escapeLoss: 2,
    shieldHits: 7, shieldCharge: 0.9, pullPower: 1, minPull: 12, caption: '厚壳编队 · 更快下落' },
  { id: 'carnival', name: '狂欢', color: '#9D6474', speed: 1.35, count: 1.1, interval: .98, cap: 40, radius: 21,
    ghostLimit: 2, ghostSpeed: 155, ghostTell: 0.55, ghostAfter: 14, bossTempo: 1.22, bossHp: 1.5, bossCount: .95, bossEscape: 195, escapeLoss: 2,
    shieldHits: 8, shieldCharge: 0.92, pullPower: 1, minPull: 12, caption: '厚壳混编 · 更强技能' }
];
function difficulty(game) { return modes.find(m => m.id === game.difficultyId) || modes[2]; }
module.exports = { modes, difficulty };
