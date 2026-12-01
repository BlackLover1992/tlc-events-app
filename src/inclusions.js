export const FREEBIE_RULE =
  'Freebies are only for clients who avail the whole package as listed. If any item is removed or the package is customized, the freebies no longer apply.';

export const LED_UNIT = 'ft';

export const TYPE_LABELS = {
  tick: 'Tick box',
  qty: 'Number (pax, pcs, ...)',
  choice: 'Choice (pick one)',
  size: 'Size (width × height)',
  layers: 'Layers',
};

const I = (key, label, type = 'tick', extra = {}) => ({ key, label, type, unit: '', options: [], ...extra });

// Used until the list loads from the database (and as a fallback)
export const DEFAULT_CATALOG = [
  I('venue', 'Venue', 'choice', { options: ['Small', 'Big'] }),
  I('food', 'Food', 'qty', { unit: 'pax' }),
  I('church_design', 'Church Design'),
  I('ceiling_works', 'Ceiling Works'),
  I('tunnel_entrance', 'Tunnel Entrance'),
  I('vip_centerpiece', 'VIP Centerpiece'),
  I('vip_chairs', 'VIP Chairs', 'qty', { unit: 'pax' }),
  I('vip_table', 'Elegant Table for VIP'),
  I('make_up', 'Make Up', 'qty', { unit: 'pax' }),
  I('flower_girls', 'Flower Girls', 'qty', { unit: 'pax' }),
  I('gown_suit', 'Gown & Suit'),
  I('entourage_gowns', 'Entourage Gowns', 'qty', { unit: 'pax' }),
  I('entourage_suits', 'Entourage Suits', 'qty', { unit: 'pax' }),
  I('led_wall', 'LED Wall', 'size'),
  I('sounds_lights', 'Sounds and Lights'),
  I('dj', 'DJ'),
  I('emcee', 'Emcee'),
  I('low_lying_effect', 'Low-Lying Effect'),
  I('photobooth', 'Photobooth'),
  I('wedding_cake', 'Wedding Cake', 'layers'),
  I('bridal_car', 'Bridal Car'),
  I('photos_video', 'Photos and Video'),
  I('prenup', 'Prenup'),
  I('side_videos', 'Side Videos'),
  I('side_photos', 'Side Photos'),
  I('sde_video', 'SDE Video'),
  I('sde_photos', 'SDE Photos'),
  I('invitations', 'Wedding Invitations', 'qty', { unit: 'pcs' }),
  I('bouquets', 'Bouquets'),
  I('corsage', 'Corsage'),
  I('coordinators', 'Coordinators (during the event)'),
  I('van', 'Van', 'qty', { unit: 'van(s)' }),
  I('dance_floor', 'Dance Floor'),
  I('full_coordination', 'Full Coordination'),
  I('prenup_makeup', 'Make up during Prenup'),
  I('pica_pica', 'Pica-Pica per table'),
  I('robes', 'Robes'),
];

let CATALOG = DEFAULT_CATALOG;

// Called by the app whenever the list is loaded from the database
export function setInclusionCatalog(items) {
  CATALOG = items && items.length ? items : DEFAULT_CATALOG;
}

export function getInclusionCatalog() {
  return CATALOG;
}

// Short text for an item's value, e.g. "150 pax", "Big", "12 × 8 ft", "3 layers"
export function detail(def, v) {
  if (!v) return '';
  if (def.type === 'choice') return v.choice || '';
  if (def.type === 'qty') return v.qty ? `${v.qty}${def.unit ? ` ${def.unit}` : ''}` : '';
  if (def.type === 'size') return v.width && v.height ? `${v.width} × ${v.height} ${LED_UNIT}` : '';
  if (def.type === 'layers') return v.layers ? `${v.layers} layer${Number(v.layers) === 1 ? '' : 's'}` : '';
  return '';
}

// How many of an item the package gives (used for flower girls)
export function qtyOf(stored, key) {
  const v = stored && stored[key];
  if (!v || (v.status !== 'included' && v.status !== 'freebie')) return 0;
  return Math.max(0, Math.floor(Number(v.qty) || 0));
}

// Saved data -> editable form (all values as text)
export function toFormInclusions(stored) {
  const src = stored || {};
  const out = {};
  CATALOG.forEach((def) => {
    const s = src[def.key];
    out[def.key] = {
      status: s && (s.status === 'included' || s.status === 'freebie') ? s.status : 'none',
      choice: (s && s.choice) || '',
      qty: s && s.qty != null ? String(s.qty) : '',
      width: s && s.width != null ? String(s.width) : '',
      height: s && s.height != null ? String(s.height) : '',
      layers: s && s.layers != null ? String(s.layers) : '',
    };
  });
  return out;
}

export function validateInclusions(form) {
  for (const def of CATALOG) {
    const v = form[def.key];
    if (!v || v.status === 'none') continue;
    if (def.type === 'choice' && !v.choice) {
      return `${def.label}: please choose ${def.options.join(' or ')}.`;
    }
    if (def.type === 'qty') {
      const n = Number(v.qty);
      if (!Number.isInteger(n) || n < 1) return `${def.label}: enter how many (a whole number).`;
    }
    if (def.type === 'size') {
      if (!(Number(v.width) > 0) || !(Number(v.height) > 0)) {
        return `${def.label}: enter the width and the height.`;
      }
    }
    if (def.type === 'layers') {
      const n = Number(v.layers);
      if (!Number.isInteger(n) || n < 1) return `${def.label}: enter the number of layers.`;
    }
  }
  return null;
}

// Editable form -> data to save (only ticked or freebie items)
export function normalizeInclusions(form) {
  const out = {};
  CATALOG.forEach((def) => {
    const v = form[def.key];
    if (!v || v.status === 'none') return;
    const item = { status: v.status };
    if (def.type === 'choice') item.choice = v.choice;
    if (def.type === 'qty') item.qty = Number(v.qty);
    if (def.type === 'size') {
      item.width = Number(v.width);
      item.height = Number(v.height);
    }
    if (def.type === 'layers') item.layers = Number(v.layers);
    out[def.key] = item;
  });
  return out;
}

export function listInclusions(stored) {
  const src = stored || {};
  const included = [];
  const freebies = [];
  CATALOG.forEach((def) => {
    const v = src[def.key];
    if (!v) return;
    const row = { key: def.key, label: def.label, detail: detail(def, v) };
    if (v.status === 'included') included.push(row);
    else if (v.status === 'freebie') freebies.push(row);
  });
  return { included, freebies };
}

// Plain-language list of what changed between two versions (for approvals)
export function diffInclusions(oldMap, newMap) {
  const a = oldMap || {};
  const b = newMap || {};
  const out = [];
  CATALOG.forEach((def) => {
    const x = a[def.key];
    const y = b[def.key];
    const sx = x ? x.status : 'none';
    const sy = y ? y.status : 'none';
    const dx = detail(def, x);
    const dy = detail(def, y);
    if (sx === sy && dx === dy) return;
    const tx = `${sx}${dx ? ` (${dx})` : ''}`;
    const ty = `${sy}${dy ? ` (${dy})` : ''}`;
    if (sx === 'none') out.push(`+ ${def.label}: ${ty}`);
    else if (sy === 'none') out.push(`- ${def.label}: removed (was ${tx})`);
    else out.push(`~ ${def.label}: ${tx} → ${ty}`);
  });
  return out;
}