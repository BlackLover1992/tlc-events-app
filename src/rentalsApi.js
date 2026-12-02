import { supabase } from './supabase';

const itemFromRow = (r) => ({
  id: r.id,
  name: r.name,
  category: r.category,
  description: r.description || '',
  price: Number(r.price),
  deposit: Number(r.deposit),
  maxDays: r.max_days,
  sizes: Array.isArray(r.sizes)
    ? r.sizes.map((s) => ({ label: String(s.label), qty: Number(s.qty) || 0 }))
    : [],
  isActive: r.is_active,
});

const requestFromRow = (r) => ({
  id: r.id,
  userId: r.user_id,
  clientName: r.client_name,
  itemId: r.item_id,
  itemName: r.item_name,
  size: r.size_label,
  qty: r.qty,
  start: r.start_date,
  end: r.end_date,
  fee: Number(r.fee),
  deposit: Number(r.deposit),
  extra: Number(r.extra_charges),
  paid: Number(r.paid),
  depositStatus: r.deposit_status,
  status: r.status,
  notes: r.notes || '',
  adminNote: r.admin_note || '',
  createdAt: r.created_at,
});

export async function fetchRentalItems() {
  const { data, error } = await supabase
    .from('rental_items')
    .select('*')
    .order('category', { ascending: true })
    .order('name', { ascending: true });
  if (error) return { error, items: [] };
  return { items: data.map(itemFromRow) };
}

export async function fetchRentalRequests() {
  const { data, error } = await supabase
    .from('rental_requests')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(300);
  if (error) return { error, requests: [] };
  return { requests: data.map(requestFromRow) };
}

// Stock left per size for the chosen dates
export async function getAvailability(itemId, start, end) {
  const { data, error } = await supabase.rpc('rental_available', {
    p_item: itemId,
    p_start: start,
    p_end: end,
  });
  if (error) return { error, rows: [] };
  return {
    rows: (data || []).map((r) => ({
      label: r.size_label,
      total: r.total,
      reserved: r.reserved,
      available: r.available,
    })),
  };
}

export async function createRentalRequest(r, user) {
  // The price, deposit and item name are filled in by the database
  const { data, error } = await supabase
    .from('rental_requests')
    .insert({
      user_id: user.id,
      client_name: user.name,
      item_id: r.itemId,
      size_label: r.size,
      qty: r.qty,
      start_date: r.start,
      end_date: r.end,
      notes: r.notes || null,
    })
    .select()
    .single();
  if (error) return { error };
  return { request: requestFromRow(data) };
}

export async function updateRentalRequest(id, fields) {
  const row = {};
  if (fields.status !== undefined) row.status = fields.status;
  if (fields.paid !== undefined) row.paid = fields.paid;
  if (fields.extra !== undefined) row.extra_charges = fields.extra;
  if (fields.depositStatus !== undefined) row.deposit_status = fields.depositStatus;
  if (fields.adminNote !== undefined) row.admin_note = fields.adminNote;

  const { data, error } = await supabase
    .from('rental_requests')
    .update(row)
    .eq('id', id)
    .select()
    .single();
  if (error) return { error };
  return { request: requestFromRow(data) };
}

// ----- Admin only: the catalog -----
export async function saveRentalItem(item, id) {
  const row = {
    name: item.name,
    category: item.category,
    description: item.description,
    price: item.price,
    deposit: item.deposit,
    max_days: item.maxDays,
    sizes: item.sizes,
  };
  const query = id
    ? supabase.from('rental_items').update(row).eq('id', id)
    : supabase.from('rental_items').insert(row);
  const { data, error } = await query.select().single();
  if (error) return { error };
  return { item: itemFromRow(data) };
}

export async function setRentalItemActive(id, isActive) {
  const { data, error } = await supabase
    .from('rental_items')
    .update({ is_active: isActive })
    .eq('id', id)
    .select()
    .single();
  if (error) return { error };
  return { item: itemFromRow(data) };
}