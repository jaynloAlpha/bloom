const theme = require('../config/theme');
const material = require('./home-material');
const config = require('../config/compliance');

function widthOf(r, text, size) {
  const c = r.ctx;
  c.save();
  c.font = size + 'px ' + theme.font;
  let w = null;
  if (c.measureText) {
    const m = c.measureText(String(text));
    if (m && typeof m.width === 'number') w = m.width;
  }
  c.restore();
  return w === null ? String(text).length * size : w;
}

function wrap(r, text, size, maxWidth) {
  const c = r.ctx;
  c.save();
  c.font = size + 'px ' + theme.font;
  const width = s => {
    if (!c.measureText) return s.length * size;
    const m = c.measureText(s);
    return m && typeof m.width === 'number' ? m.width : s.length * size;
  };
  const out = [];
  let line = '';
  for (const ch of String(text)) {
    if (line && width(line + ch) > maxWidth) {
      out.push(line);
      line = ch;
    } else {
      line += ch;
    }
  }
  if (line) out.push(line);
  c.restore();
  return out;
}

function priorityButton(r, action, label, x, y, w, h, primary) {
  r.button(action, label, x, y, w, h, primary);
  const a = r.actions.pop();
  if (a) r.priority.push(a);
}

// 右上角竖排适龄标：上格评级、下格「适龄提示」，避开微信胶囊。
function badge(r, g) {
  const x = 333, y = 58, w = 41, h = 60;
  const c = r.ctx;
  c.save();
  r.box(x + 1.5, y + 2, w, h, 5, '#211C1955', null);
  r.box(x, y, w, h, 5, '#FFF6DC', theme.ink);
  r.text(config.age.rating, x + w / 2, y + 15, 17, '#B2402F', 'center', true);
  c.fillStyle = material.palette.teal;
  c.fillRect(x + 1.5, y + 30, w - 3, h - 31.5);
  r.text('适龄', x + w / 2, y + 40, 10, '#FFF6DC', 'center', true);
  r.text('提示', x + w / 2, y + 52, 10, '#FFF6DC', 'center', true);
  c.strokeStyle = theme.ink;
  c.lineWidth = 1.2;
  c.beginPath();
  c.moveTo(x, y + 30);
  c.lineTo(x + w, y + 30);
  c.stroke();
  r.priority.push({ action: 'open-age', x: x - 4, y: y - 4, w: w + 8, h: h + 8 });
  c.restore();
}

// 底部勾选行：复选框 + 「我已阅读并同意《隐私政策》和《用户协议》」。
function consentLine(r, g) {
  const c = r.ctx;
  const checked = require('../game/compliance').accepted(g.profile);
  const size = 11;
  const seg = config.consent;
  const parts = [
    { text: seg.prefix, link: null },
    { text: seg.privacy, link: 'open-privacy' },
    { text: seg.and, link: null },
    { text: seg.terms, link: 'open-terms' }
  ];
  const gap = 5, box = 15;
  let total = box + gap;
  for (const p of parts) total += widthOf(r, p.text, size) + 1;

  // 跟随首页内容一起上移：短屏（logicalHeight < 844）时「开始游戏」会上移，
  // 勾选行固定贴它上方，避免和按钮热区重叠。
  const shift = (r.height - 844) / 2;
  const y = 486 + shift;
  let x = 195 - total / 2;
  c.save();
  // 半透明奶油底，避免文字压在花哨背景上看不清
  r.box(x - 9, y - 12, total + 18, 24, 7, '#FFF2D2D9', null);
  r.box(x, y - box / 2, box, box, 3, checked ? material.palette.teal : '#FFF6DC', theme.ink);
  if (checked) {
    c.strokeStyle = '#FFF6DC';
    c.lineWidth = 1.9;
    c.beginPath();
    c.moveTo(x + 3.5, y);
    c.lineTo(x + 6, y + 3.5);
    c.lineTo(x + 11.5, y - 4);
    c.stroke();
  }
  r.priority.push({ action: 'consent-toggle', x: x - 8, y: y - 14, w: box + 16, h: 28 });
  x += box + gap;

  c.textAlign = 'left';
  c.textBaseline = 'middle';
  for (const p of parts) {
    const w = widthOf(r, p.text, size);
    r.text(p.text, x, y, size, p.link ? '#8A4B2A' : '#43331F', 'left');
    if (p.link) {
      c.strokeStyle = '#8A4B2A';
      c.lineWidth = 0.7;
      c.beginPath();
      c.moveTo(x, y + 7.5);
      c.lineTo(x + w, y + 7.5);
      c.stroke();
      r.priority.push({ action: p.link, x: x - 2, y: y - 13, w: w + 4, h: 26 });
    }
    x += w + 1;
  }

  c.restore();
}

// 条款正文排版：标题 11px，正文 9px，行高 14，段间距 5。
const LAYOUT = { pad: 16, head: 15, body: 13, line: 21, gap: 9, headGap: 12 };

function layout(r, sections, contentWidth) {
  const rows = [];
  let height = 0;
  for (const section of sections) {
    height += LAYOUT.headGap;
    rows.push({ h: section.h, y: height, size: LAYOUT.head, bold: true, color: '#7A4A2C' });
    height += 24;
    for (const para of section.p) {
      for (const line of wrap(r, para, LAYOUT.body, contentWidth)) {
        rows.push({ t: line, y: height, size: LAYOUT.body, bold: false, color: '#3A2C1F' });
        height += LAYOUT.line;
      }
      height += LAYOUT.gap;
    }
  }
  return { rows, height: height + LAYOUT.pad };
}

function panel(r, g, node) {
  const c = r.ctx;
  const state = g.compliance;
  c.save();
  c.fillStyle = '#2A2118AA';
  c.fillRect(0, 0, 390, r.height);

  const x = 39, w = 312;
  const h = Math.min(r.height - 36, 560);
  const top = (r.height - h) / 2;
  const contentTop = top + 40;
  const contentBottom = top + h - 62;
  const viewHeight = contentBottom - contentTop;

  r.box(x + 2, top + 5, w, h, 16, '#3A2C1F66');
  r.box(x, top, w, h, 16, material.palette.cream, material.palette.teal);
  r.box(x + 6, top + 6, w - 12, h - 12, 12, null, material.palette.gold);

  r.text(node.title, x + w / 2, top + 22, 16, theme.ink, 'center', true);
  c.strokeStyle = '#B49B70';
  c.lineWidth = 0.8;
  c.beginPath();
  c.moveTo(x + 18, top + 34);
  c.lineTo(x + w - 18, top + 34);
  c.stroke();

  const textWidth = w - LAYOUT.pad * 2 - 8;
  const doc = layout(r, node.sections, textWidth);
  const maxScroll = Math.max(0, doc.height - viewHeight);
  const scroll = Math.max(0, Math.min(maxScroll, state.scroll || 0));
  state.scroll = scroll;
  state.maxScroll = maxScroll;

  c.save();
  c.beginPath();
  c.rect(x + 8, contentTop, w - 16, viewHeight);
  c.clip();
  c.translate(x + LAYOUT.pad, contentTop - scroll);
  for (const row of doc.rows) {
    const y = row.y - scroll;
    if (y < -20 || y > viewHeight + 20) continue;
    if (row.h) r.text(row.h, 0, row.y, row.size, row.color, 'left', true);
    else r.text(row.t, 0, row.y, row.size, row.color, 'left');
  }
  c.restore();

  if (maxScroll > 0) {
    const trackX = x + w - 12, trackTop = contentTop + 4, trackH = viewHeight - 8;
    c.fillStyle = '#B49B7044';
    c.fillRect(trackX, trackTop, 3, trackH);
    const thumbH = Math.max(22, trackH * viewHeight / doc.height);
    const thumbY = trackTop + (trackH - thumbH) * (scroll / maxScroll);
    c.fillStyle = '#8A6F4C';
    c.fillRect(trackX, thumbY, 3, thumbH);
  }

  if (node.consent) {
    const bw = 128, gap = 10;
    const left = x + (w - (bw * 2 + gap)) / 2;
    priorityButton(r, 'consent-accept-start', state.fromStart?'同意并开始':'同意条款', left, top + h - 52, bw, 38, true);
    priorityButton(r, 'consent-decline', '暂不同意', left + bw + gap, top + h - 52, bw, 38, false);
  } else {
    priorityButton(r, 'compliance-close', '关闭', x + (w - 168) / 2, top + h - 52, 168, 38, true);
  }
  c.restore();
}

function modal(r, g) {
  const s = g.compliance;
  if (!s) return;
  const doc = s.kind === 'terms' ? config.terms : s.kind === 'age' ? config.age : config.privacy;
  const accepted = require('../game/compliance').accepted(g.profile);
  // 未同意时：给「同意并开始 / 暂不同意」；已同意（或适龄说明）：只给关闭。
  const consent = s.kind !== 'age' && !accepted;
  panel(r, g, { title: doc.title, sections: doc.sections, consent });
}

module.exports = { badge, consentLine, modal, wrap, layout };
