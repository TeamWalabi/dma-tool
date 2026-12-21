// Scoring rule: every statement is a capability (C) or barrier (B).
// A level is achieved when at least half of all its statements (C and B) are
// checked AND every capability of all previous levels is checked.

const BARRIER_HINT = /\b(no|not|lacks?|lacking|limited|without|ad[ -]hoc|isolated|siloed|hinders?|fragmented|inconsistent|reactive|resist\w*|outdated|legacy|geen|niet|nauwelijks|beperkte?|ontbreek\w*|versnipperd\w*|verouderde?|zonder|vrijwel|inconsistente?|reactief|weerstand|langs elkaar heen|alleen|nog)\b/i;

/** Proposal used when a model has no explicit type for a statement. */
export function suggestBulletType(text) {
  return BARRIER_HINT.test(String(text || '')) ? 'B' : 'C';
}

export function bulletType(opt, i) {
  const explicit = opt && Array.isArray(opt.bulletTypes) ? String(opt.bulletTypes[i] || '').trim().toUpperCase() : '';
  if (explicit === 'B' || explicit === 'C') return explicit;
  return suggestBulletType(opt && opt.bullets ? opt.bullets[i] : '');
}

function capabilitiesComplete(opt, checks) {
  return (opt.bullets || []).every((_, i) => bulletType(opt, i) !== 'C' || !!checks[i]);
}

export function levelStatuses(options, checkedMap = {}) {
  return options.map((opt, idx) => {
    const n = (opt.bullets || []).length;
    const checks = checkedMap[opt.value] || [];
    const count = (opt.bullets || []).filter((_, i) => !!checks[i]).length;
    const blocking = options.slice(0, idx).find(p => !capabilitiesComplete(p, checkedMap[p.value] || []));
    const halfMet = n > 0 && count >= Math.ceil(n / 2);
    return { achieved: halfMet && !blocking, locked: !!blocking, blockingLevel: blocking || null, count };
  });
}

export function achievedLevelIndex(options, checkedMap) {
  const s = levelStatuses(options, checkedMap);
  let last = -1;
  s.forEach((x, i) => { if (x.achieved) last = i; });
  return last;
}
