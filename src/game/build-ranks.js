// Rank effects are deltas, not copies of R1. Ownership, removal and sealing
// must all use this contract or a Lv.3 ability silently triples its old stats.
function ranks(u) { return u.ranks || Array.from({ length: u.max || 1 }, () => ({ effect: u.effect || {} })); }
function next(u, run) { return ranks(u)[run.build[u.id] || 0]; }
function total(u, rank) {
  const result = {};
  for (const r of ranks(u).slice(0, rank)) for (const [k, v] of Object.entries(r.effect || {})) result[k] = (result[k] || 0) + v;
  return result;
}
function mastered(run) { return Object.values(run.build).filter(rank => rank >= 3).length; }
function view(u, run) {
  const rank = run.build[u.id] || 0, r = next(u, run);
  if (!rank || !r) return u;
  return { ...u, short: r.short || u.short, details: r.details || u.details };
}
module.exports = { ranks, next, total, mastered, view };
