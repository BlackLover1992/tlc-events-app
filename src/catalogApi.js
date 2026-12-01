import { supabase } from './supabase';

const pkgFromRow = (r) => ({
  id: r.id,
  categoryId: r.category_id,
  categoryName: r.category_name,
  name: r.name,
  price: Number(r.price),
  guestCapacity: r.guest_capacity,
  description: r.description || '',
  inclusions: r.inclusions || {},
  party: r.party || {},
  isActive: r.is_active,
});

const motifFromRow = (r) => ({
  id: r.id,
  name: r.name,
  color: r.color,
  available: r.available,
  reservedDates: Array.isArray(r.reserved_dates) ? r.reserved_dates : [],
});

const categoryFromRow = (r) => ({
  id: r.id,
  name: r.name,
  icon: r.icon || '🎉',
  description: r.description || '',
  partyTemplate: r.party_template || 'general',
  isActive: r.is_active,
  sortOrder: r.sort_order || 0,
});

const itemFromRow = (r) => ({
  id: r.id,
  key: r.key,
  label: r.label,
  type: r.type || 'tick',
  unit: r.unit || '',
  options: Array.isArray(r.options) ? r.options : [],
  active: r.is_active,
  sortOrder: r.sort_order || 0,
});

const changeFromRow = (r) => ({
  id: r.id,
  kind: r.kind,
  targetId: r.target_id,
  proposed: r.proposed,
  status: r.status,
  submittedBy: r.submitted_by,
  submittedByName: r.submitted_by_name,
  reviewNote: r.review_note,
  reviewedByName: r.reviewed_by_name,
  createdAt: r.created_at,
  reviewedAt: r.reviewed_at,
});

export async function fetchPackages() {
  const { data, error } = await supabase.from('packages').select('*').order('id', { ascending: true });
  if (error) return { error, packages: [] };
  return { packages: data.map(pkgFromRow) };
}

export async function fetchMotifs() {
  const { data, error } = await supabase.from('motifs').select('*').order('id', { ascending: true });
  if (error) return { error, motifs: [] };
  return { motifs: data.map(motifFromRow) };
}

export async function fetchCategories() {
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true });
  if (error) return { error, categories: [] };
  return { categories: data.map(categoryFromRow) };
}

export async function fetchInclusionItems() {
  const { data, error } = await supabase
    .from('inclusion_items')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('id', { ascending: true });
  if (error) return { error, items: [] };
  return { items: data.map(itemFromRow) };
}

export async function fetchChanges() {
  const { data, error } = await supabase
    .from('content_changes')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) return { error, changes: [] };
  return { changes: data.map(changeFromRow) };
}

// ----- Admin: publish directly -----
export async function savePackageDirect(p, id) {
  const row = {
    category_id: p.categoryId,
    category_name: p.categoryName,
    name: p.name,
    price: p.price,
    guest_capacity: p.guestCapacity,
    description: p.description,
    inclusions: p.inclusions,
    updated_at: new Date().toISOString(),
  };
  // Older pending proposals have no party sizes: leave the saved ones alone
  if (p.party) row.party = p.party;
  const query = id
    ? supabase.from('packages').update(row).eq('id', id)
    : supabase.from('packages').insert({ ...row, is_active: true });
  const { data, error } = await query.select().single();
  if (error) return { error };
  return { package: pkgFromRow(data) };
}

export async function setPackageActive(id, isActive) {
  const { data, error } = await supabase
    .from('packages')
    .update({ is_active: isActive, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();
  if (error) return { error };
  return { package: pkgFromRow(data) };
}

export async function saveMotifDirect(m, id) {
  const row = {
    name: m.name,
    color: m.color,
    available: m.available,
    reserved_dates: m.reservedDates,
  };
  const query = id
    ? supabase.from('motifs').update(row).eq('id', id)
    : supabase.from('motifs').insert(row);
  const { data, error } = await query.select().single();
  if (error) return { error };
  return { motif: motifFromRow(data) };
}

// ----- Admin only: categories -----
export async function saveCategory(c, id) {
  const row = {
    name: c.name,
    icon: c.icon,
    description: c.description,
    party_template: c.partyTemplate,
  };
  const query = id
    ? supabase.from('categories').update(row).eq('id', id)
    : supabase.from('categories').insert({ ...row, id: c.newId, sort_order: c.sortOrder });
  const { data, error } = await query.select().single();
  if (error) return { error };

  // Keep the category name on its packages in step with a rename
  if (id) {
    const { error: syncError } = await supabase
      .from('packages')
      .update({ category_name: c.name })
      .eq('category_id', id);
    if (syncError) return { error: syncError };
  }
  return { category: categoryFromRow(data) };
}

export async function setCategoryActive(id, isActive) {
  const { data, error } = await supabase
    .from('categories')
    .update({ is_active: isActive })
    .eq('id', id)
    .select()
    .single();
  if (error) return { error };
  return { category: categoryFromRow(data) };
}

// ----- Admin only: inclusion items -----
export async function saveInclusionItem(item, id) {
  const query = id
    ? supabase
        .from('inclusion_items')
        .update({ label: item.label, unit: item.unit || null, options: item.options })
        .eq('id', id)
    : supabase.from('inclusion_items').insert({
        key: item.key,
        label: item.label,
        type: item.type,
        unit: item.unit || null,
        options: item.options,
        sort_order: item.sortOrder,
      });
  const { data, error } = await query.select().single();
  if (error) return { error };
  return { item: itemFromRow(data) };
}

export async function setInclusionItemActive(id, isActive) {
  const { data, error } = await supabase
    .from('inclusion_items')
    .update({ is_active: isActive })
    .eq('id', id)
    .select()
    .single();
  if (error) return { error };
  return { item: itemFromRow(data) };
}

// ----- Staff: propose a change for the admin to approve -----
export async function submitChange({ kind, targetId, proposed, user, replaceId }) {
  if (replaceId) {
    const { error: delError } = await supabase.from('content_changes').delete().eq('id', replaceId);
    if (delError) return { error: delError };
  }
  const { error } = await supabase.from('content_changes').insert({
    kind,
    target_id: targetId || null,
    proposed,
    submitted_by: user.id,
    submitted_by_name: user.name,
  });
  if (error) return { error };
  return {};
}

export async function withdrawChange(id) {
  const { data, error } = await supabase.from('content_changes').delete().eq('id', id).select();
  if (error) return { error };
  if (!data || data.length === 0) return { error: { message: 'Nothing was withdrawn.' } };
  return {};
}

// ----- Admin: review proposals -----
export async function approveChange(change, adminName) {
  const { data: claimed, error: claimError } = await supabase
    .from('content_changes')
    .update({ status: 'Approved', reviewed_by_name: adminName, reviewed_at: new Date().toISOString() })
    .eq('id', change.id)
    .eq('status', 'Pending')
    .select();
  if (claimError) return { error: claimError };
  if (!claimed || claimed.length === 0) return { error: { message: 'This change was already handled.' } };

  const applied =
    change.kind === 'package'
      ? await savePackageDirect(change.proposed, change.targetId)
      : await saveMotifDirect(change.proposed, change.targetId);

  if (applied.error) {
    // Put it back so it can be approved again
    await supabase
      .from('content_changes')
      .update({ status: 'Pending', reviewed_by_name: null, reviewed_at: null })
      .eq('id', change.id);
    return { error: applied.error };
  }
  return {};
}

export async function rejectChange(id, note, adminName) {
  const { data, error } = await supabase
    .from('content_changes')
    .update({
      status: 'Rejected',
      review_note: note || null,
      reviewed_by_name: adminName,
      reviewed_at: new Date().toISOString(),
    })
    .eq('id', id)
    .eq('status', 'Pending')
    .select();
  if (error) return { error };
  if (!data || data.length === 0) return { error: { message: 'This change was already handled.' } };
  return {};
}