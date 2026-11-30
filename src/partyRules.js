// =====================================================================
// PARTY RULES: which roles each package allows, and how many.
//
//   included = how many people the package price covers
//   max      = the most a client may add. If max is higher than included,
//              every person beyond "included" counts as an EXTRA that
//              carries an additional fee.
//
// The numbers below are SAMPLES. Edit them to match what each TLC package
// really includes, then save, commit and push.
// =====================================================================

export const SIZING = {
  STAFF: 'Names Only',
  CLIENT: 'Client Fills Measurements',
  SETTLED: 'Settled',
};

const rule = (role, included, max = included) => ({ role, included, max });

// Every wedding has these. Best Man and Maid of Honor: 1 included,
// up to 3 more for an additional fee (change the 4 to allow more or fewer).
const WEDDING_CORE = [
  rule('Groom', 1),
  rule('Bride', 1),
  rule("Groom's Mother", 1),
  rule("Groom's Father", 1),
  rule("Bride's Mother", 1),
  rule("Bride's Father", 1),
  rule('Best Man', 1, 4),
  rule('Maid of Honor', 1, 4),
];

// These counts depend on the package. Use 0 to leave a role out.
const wedding = ({ groomsmen, bridesmaids, ringBearers, bibleBearers, coinBearers, flowerGirls }) =>
  [
    ...WEDDING_CORE,
    rule('Groomsman', groomsmen),
    rule('Bridesmaid', bridesmaids),
    rule('Ring Bearer', ringBearers),
    rule('Bible Bearer', bibleBearers),
    rule('Coin Bearer', coinBearers),
    rule('Flower Girl', flowerGirls),
  ].filter((r) => r.max > 0);

const STANDARD_WEDDING = wedding({
  groomsmen: 4, bridesmaids: 4, ringBearers: 1, bibleBearers: 1, coinBearers: 1, flowerGirls: 2,
});

const DEBUT = [
  rule('Debutante', 1),
  rule("Debutante's Mother", 1),
  rule("Debutante's Father", 1),
  rule('Escort', 1),
  rule('Rose Escort', 18),
  rule('Candle Lighter', 18),
];

const BAPTISM = [
  rule('Baby', 1),
  rule('Mother', 1),
  rule('Father', 1),
  rule('Godfather (Ninong)', 2),
  rule('Godmother (Ninang)', 2),
];

const GENERAL = [rule('Celebrant', 2), rule('Family Member', 10)];

// Rules per package. The name must match the package name in src/data.js exactly.
export const PACKAGE_RULES = {
  'Eternal Blush Wedding': wedding({
    groomsmen: 6, bridesmaids: 6, ringBearers: 1, bibleBearers: 1, coinBearers: 1, flowerGirls: 4,
  }),
  'Classic White Pearl Wedding': wedding({
    groomsmen: 4, bridesmaids: 4, ringBearers: 1, bibleBearers: 1, coinBearers: 0, flowerGirls: 2,
  }),
  'Royal Debut Celebration': DEBUT,
  'Garden Baptism Bliss': BAPTISM,
};

// Used for a new package that is not listed above yet
const CATEGORY_RULES = {
  'Wedding Packages': STANDARD_WEDDING,
  'Debut Packages': DEBUT,
  'Baptism Packages': BAPTISM,
  'Anniversary Packages': GENERAL,
};

export function getRules(booking) {
  return PACKAGE_RULES[booking.packageName] || CATEGORY_RULES[booking.eventType] || GENERAL;
}

// Works out who counts as an "extra" (beyond the included number, in the order added)
export function summarizeExtras(rules, members) {
  const ids = new Set();
  const list = [];
  rules.forEach((rl) => {
    if (rl.max <= rl.included) return;
    const people = members.filter((m) => m.role === rl.role);
    people.slice(rl.included).forEach((m) => ids.add(m.id));
    if (people.length > rl.included) list.push({ role: rl.role, count: people.length - rl.included });
  });
  return { ids, list, total: ids.size };
}