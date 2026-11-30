export const FREEBIE_RULE =
  'Freebies are only for clients who avail the whole package as listed. If any item is removed or the package is customized, the freebies no longer apply.';

export const LED_UNIT = 'ft';

// type: choice | qty | size | layers (anything else is a plain tick box)
export const INCLUSION_CATALOG = [
  { key: 'venue', label: 'Venue', type: 'choice', options: ['Small', 'Big'] },
  { key: 'food', label: 'Food', type: 'qty', unit: 'pax' },
  { key: 'church_design', label: 'Church Design' },
  { key: 'ceiling_works', label: 'Ceiling Works' },
  { key: 'tunnel_entrance', label: 'Tunnel Entrance' },
  { key: 'vip_centerpiece', label: 'VIP Centerpiece' },
  { key: 'vip_chairs', label: 'VIP Chairs', type: 'qty', unit: 'pax' },
  { key: 'vip_table', label: 'Elegant Table for VIP' },
  { key: 'make_up', label: 'Make Up', type: 'qty', unit: 'pax' },
  { key: 'flower_girls', label: 'Flower Girls', type: 'qty', unit: 'pax' },
  { key: 'gown_suit', label: 'Gown & Suit' },
  { key: 'entourage_gowns', label: 'Entourage Gowns', type: 'qty', unit: 'pax' },
  { key: 'entourage_suits', label: 'Entourage Suits', type: 'qty', unit: 'pax' },
  { key: 'led_wall', label: 'LED Wall', type: 'size' },
  { key: 'sounds_lights', label: 'Sounds and Lights' },
  { key: 'dj', label: 'DJ' },
  { key: 'low_lying_effect', label: 'Low-Lying Effect' },
  { key: 'photobooth', label: 'Photobooth' },
  { key: 'wedding_cake', label: 'Wedding Cake', type: 'layers' },
  { key: 'bridal_car', label: 'Bridal Car' },
  { key: 'photos_video', label: 'Photos and Video' },
  { key: 'prenup', label: 'Prenup' },
  { key: 'side_videos', label: 'Side Videos' },
  { key: 'side_photos', label: 'Side Photos' },
  { key: 'invitations', label: 'Wedding Invitations', type: 'qty', unit: 'pcs' },
  { key: 'bouquets', label: 'Bouquets' },
  { key: 'corsage', label: 'Corsage' },
  { key: 'coordinators', label: 'Coordinators (during the event)' },
  { key: 'van', label: 'Van', type: 'qty', unit: 'van(s)' },
  { key: 'dance_floor', label: 'Dance Floor' },
  { key: 'full_coordination', label: 'Full Coordination' },
  { key: 'prenup_makeup', label: 'Make up during Prenup' },
  { key: 'pica_pica', label: 'Pica-Pica per table' },
  { key: 'robes', label: 'Robes' },
];

// Short text for an item's value, e.g. "150 pax", "Big", "12 × 8 ft", "3 layers"
export function detail(def, v) {
  if (!v) return '';
  if (def.type === 'choice') return v.choice || '';
  if (def.type === 'qty') return v.qty ? `${v.qty} ${def.unit}` : '';
  if (def.type === 'size') return v.width && v.height ? `${v.width} × ${v.height} ${LED_UNIT}` : '';
  if (def.type === 'layers') return v.layers ? `${v.layers} layer${Number(v.layers) === 1 ? '' : 's'}` : '';
  return '';
}

// Saved data -> editable form (all values as text)
export function toFormInclusions(stored) {
  const src = stored || {};
  const out = {};
  INCLUSION_CATALOG.forEach((def) => {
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
  for (const def of INCLUSION_CATALOG) {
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
  INCLUSION_CATALOG.forEach((def) => {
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
  INCLUSION_CATALOG.forEach((def) => {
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
  INCLUSION_CATALOG.forEach((def) => {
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