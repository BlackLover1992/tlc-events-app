import { supabase } from './supabase';

const num = (v) => (v === null || v === undefined ? null : Number(v));
const toNum = (v) => (v === '' || v === null || v === undefined ? null : Number(v));

const fromRow = (r) => ({
  id: r.id,
  name: r.name,
  role: r.role,
  height: num(r.height_in),
  chest: num(r.chest_in),
  waist: num(r.waist_in),
  hips: num(r.hips_in),
  shoulder: num(r.shoulder_in),
  sleeve: num(r.sleeve_in),
  length: num(r.length_in),
  notes: r.notes,
});

const toRow = (m) => ({
  name: m.name.trim(),
  role: m.role || null,
  height_in: toNum(m.height),
  chest_in: toNum(m.chest),
  waist_in: toNum(m.waist),
  hips_in: toNum(m.hips),
  shoulder_in: toNum(m.shoulder),
  sleeve_in: toNum(m.sleeve),
  length_in: toNum(m.length),
  notes: m.notes.trim() || null,
});

export async function fetchPartyMembers(bookingDbId) {
  const { data, error } = await supabase
    .from('party_members')
    .select('*')
    .eq('booking_id', bookingDbId)
    .order('created_at', { ascending: true });
  if (error) return { error, members: [] };
  return { members: data.map(fromRow) };
}

export async function savePartyMember(bookingDbId, m) {
  const row = toRow(m);
  const query = m.id
    ? supabase.from('party_members').update(row).eq('id', m.id)
    : supabase.from('party_members').insert({ ...row, booking_id: bookingDbId });
  const { data, error } = await query.select().single();
  if (error) return { error };
  return { member: fromRow(data) };
}

export async function deletePartyMember(id) {
  const { data, error } = await supabase
    .from('party_members')
    .delete()
    .eq('id', id)
    .select();
  if (error) return { error };
  if (!data || data.length === 0) return { error: { message: 'Nothing was removed.' } };
  return {};
}