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
  isActive: r.is_active,
});

const motifFromRow = (r) => ({
  id: r.id,
  name: r.name,
  color: r.color,
  available: r.available,
  reservedDates: Array.isArray(r.reserved_dates) ? r.reserved_dates : [],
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