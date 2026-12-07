// Capability channels, not six interchangeable currencies. Existing status
// timers remain seconds; these names must never be written over status.burn.
module.exports = {
  burn: { name: '烬', color: '#C5663F', carrier: 'target', signal: 'burning' },
  frost: { name: '霜', color: '#5599A7', carrier: 'target', signal: 'chilled-or-frozen' },
  gust: { name: '风压', color: '#669B88', carrier: 'space', signal: 'displacement-or-field' },
  charge: { name: '电荷', color: '#C4A94B', carrier: 'chain', signal: 'conducted-contact' },
  string: { name: '弦', color: '#A66C51', carrier: 'cast', signal: 'full-pull' },
  momentum: { name: '势', color: '#B46F85', carrier: 'cast', signal: 'third-shot' }
};
