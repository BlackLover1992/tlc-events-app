import { qtyOf } from './inclusions';

export const SIZING = {
  STAFF: 'Names Only',
  CLIENT: 'Client Fills Measurements',
  SETTLED: 'Settled',
};

// Each category picks one template. The template decides which roles the sizing tabs
// show and which size counters appear in the package editor.
export const TEMPLATES = {
  wedding: {
    label: 'Wedding',
    note: 'Couple, parents, entourage and optional sponsors',
    counters: [
      { key: 'groomsmen', label: 'Groomsmen', def: 4 },
      { key: 'bridesmaids', label: 'Bridesmaids', def: 4 },
      { key: 'bible_bearers', label: 'Bible Bearer', def: 1 },
      { key: 'ring_bearers', label: 'Ring Bearer', def: 1 },
      { key: 'arrhae_bearers', label: 'Arrhae Bearer', def: 1 },
      { key: 'principal_sponsors', label: 'Principal Sponsors', def: 0 },
      { key: 'secondary_sponsors', label: 'Secondary Sponsors', def: 0 },
    ],
  },
  debut: {
    label: 'Debut',
    note: 'Debutante, family, escort, 18 roses and 18 candles',
    counters: [
      { key: 'roses', label: '18 Roses (escorts)', def: 18 },
      { key: 'candles', label: '18 Candles', def: 18 },
    ],
  },
  baptism: {
    label: 'Baptism',
    note: 'Baby, parents and godparents',
    counters: [
      { key: 'godfathers', label: 'Godfathers (Ninong)', def: 2 },
      { key: 'godmothers', label: 'Godmothers (Ninang)', def: 2 },
    ],
  },
  general: {
    label: 'General',
    note: 'Celebrants and family members',
    counters: [{ key: 'family_members', label: 'Family members to list', def: 10 }],
  },
};

export const TEMPLATE_KEYS = Object.keys(TEMPLATES);

export const defaultCounts = (tpl) => {
  const out = {};
  (TEMPLATES[tpl] || TEMPLATES.general).counters.forEach((c) => {
    out[c.key] = c.def;
  });
  return out;
};

const rule = (label, group, included, extra = {}) => ({
  label,
  title: label,
  roles: [label],
  group,
  included,
  max: included,
  ...extra,
});

const n = (counts, key) => Math.max(0, Math.floor(Number(counts[key]) || 0));

function weddingRules(counts, flowerGirls) {
  return [
    rule('Groom', 'Couple', 1),
    rule('Bride', 'Couple', 1),
    rule("Groom's Mother", 'Parents', 1),
    rule("Groom's Father", 'Parents', 1),
    rule("Bride's Mother", 'Parents', 1),
    rule("Bride's Father", 'Parents', 1),
    // 1 included, up to 3 more at an additional fee
    rule('Best Man', 'Entourage', 1, { max: 4 }),
    rule('Maid of Honor', 'Entourage', 1, {
      max: 4,
      title: 'Maid / Matron of Honor',
      roles: ['Maid of Honor', 'Matron of Honor'],
      variants: [
        { role: 'Maid of Honor', label: 'Single · Maid of Honor' },
        { role: 'Matron of Honor', label: 'Married · Matron of Honor' },
      ],
    }),
    rule('Groomsman', 'Entourage', n(counts, 'groomsmen'), { title: 'Groomsmen' }),
    rule('Bridesmaid', 'Entourage', n(counts, 'bridesmaids'), { title: 'Bridesmaids' }),
    rule('Bible Bearer', 'Entourage', n(counts, 'bible_bearers'), { section: 'Bearers' }),
    rule('Ring Bearer', 'Entourage', n(counts, 'ring_bearers'), { section: 'Bearers' }),
    rule('Arrhae Bearer', 'Entourage', n(counts, 'arrhae_bearers'), { section: 'Bearers' }),
    rule('Flower Girl', 'Entourage', flowerGirls, { title: 'Flower Girls' }),
    rule('Principal Sponsor', 'Sponsors', n(counts, 'principal_sponsors'), { title: 'Principal Sponsors' }),
    rule('Secondary Sponsor', 'Sponsors', n(counts, 'secondary_sponsors'), { title: 'Secondary Sponsors' }),
  ].filter((r) => r.max > 0);
}

function debutRules(counts) {
  return [
    rule('Debutante', 'Debutante', 1),
    rule("Debutante's Mother", 'Family', 1),
    rule("Debutante's Father", 'Family', 1),
    rule('Escort', 'Court', 1),
    rule('Rose Escort', 'Court', n(counts, 'roses'), { title: '18 Roses' }),
    rule('Candle Lighter', 'Court', n(counts, 'candles'), { title: '18 Candles' }),
  ].filter((r) => r.max > 0);
}

function baptismRules(counts) {
  return [
    rule('Baby', 'Family', 1),
    rule('Mother', 'Family', 1),
    rule('Father', 'Family', 1),
    rule('Godfather (Ninong)', 'Godparents', n(counts, 'godfathers')),
    rule('Godmother (Ninang)', 'Godparents', n(counts, 'godmothers')),
  ].filter((r) => r.max > 0);
}

function generalRules(counts) {
  return [
    rule('Celebrant', 'Everyone', 2),
    rule('Family Member', 'Everyone', n(counts, 'family_members')),
  ].filter((r) => r.max > 0);
}

const guessTemplate = (name = '') => {
  const s = String(name).toLowerCase();
  if (s.includes('wedding')) return 'wedding';
  if (s.includes('debut')) return 'debut';
  if (s.includes('baptism') || s.includes('christening')) return 'baptism';
  return 'general';
};

// The role list for a booking, based on the package as it was when the booking was made
export function getRules(booking) {
  const ps = booking.partySnapshot;
  const hasSnap = !!(ps && ps.template && TEMPLATES[ps.template]);
  const tpl = hasSnap ? ps.template : guessTemplate(booking.eventType);
  const counts = hasSnap
    ? { ...defaultCounts(tpl), ...(ps.counts || {}) }
    : defaultCounts(tpl);
  // Older bookings have no saved package data, so they get 2 flower girls
  const flowerGirls = hasSnap ? qtyOf(booking.snapshot, 'flower_girls') : 2;

  if (tpl === 'wedding') return weddingRules(counts, flowerGirls);
  if (tpl === 'debut') return debutRules(counts);
  if (tpl === 'baptism') return baptismRules(counts);
  return generalRules(counts);
}

export function getGroups(rules) {
  const groups = [];
  rules.forEach((r) => {
    if (!groups.includes(r.group)) groups.push(r.group);
  });
  return groups;
}

export const memberRule = (rules, role) => rules.find((r) => r.roles.includes(role));

// Works out who counts as an "extra" (beyond the included number, in the order added)
export function summarizeExtras(rules, members) {
  const ids = new Set();
  const list = [];
  rules.forEach((rl) => {
    if (rl.max <= rl.included) return;
    const people = members.filter((m) => rl.roles.includes(m.role));
    people.slice(rl.included).forEach((m) => ids.add(m.id));
    if (people.length > rl.included) list.push({ role: rl.title, count: people.length - rl.included });
  });
  return { ids, list, total: ids.size };
}

// Plain-language list of party size changes (for approvals)
export function diffParty(oldParty, newParty, tpl) {
  const defs = defaultCounts(tpl);
  const a = { ...defs, ...(oldParty || {}) };
  const b = { ...defs, ...(newParty || {}) };
  const out = [];
  (TEMPLATES[tpl] || TEMPLATES.general).counters.forEach((c) => {
    if (Number(a[c.key]) !== Number(b[c.key])) out.push(`${c.label}: ${a[c.key]} → ${b[c.key]}`);
  });
  return out;
}