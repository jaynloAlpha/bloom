// 美术标准的运行约束；只影响呈现，不能改变判定、伤害与玩法随机数。
module.exports = {
  field: { enter: 0.18, exit: 0.32, frontAlpha: 0.66, backAlpha: 0.32, motes: 8, spiralSteps: 54 },
  impact: { denseAt: 14, normalFragments: 7, denseFragments: 4, flashEnd: 0.16 },
  projectile: { featuredDense: 10, featuredNormal: 24 },
  colors: {
    dark: { shadow: '#252D2D', body: '#4D5857', light: '#8C9A96', core: '#C0CCC1' },
    wind: { shadow: '#508A91', body: '#86C9C1', light: '#C4F3DB', core: '#E9FFF0' },
    fire: { shadow: '#9B503B', body: '#DA783C', light: '#F4BA59', core: '#FFF1BF' },
    ice: { shadow: '#507F9D', body: '#86C6DB', light: '#C9F1F2', core: '#F0FFFF' },
    electric: { shadow: '#997A42', body: '#DEC45B', light: '#FAE7A0', core: '#FFF9DB' },
    arcane: { shadow: '#71608F', body: '#AD91C7', light: '#DAC9E9', core: '#FFF4D8' }
  }
};
