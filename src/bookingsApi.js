import { supabase } from './supabase';

const fromRow = (r) => ({
  dbId: r.id,
  id: `BK-${1000 + r.id}`,
  clientName: r.client_name,
  eventType: r.event_type,
  packageName: r.package_name,
  packageId: r.package_id,
  snapshot: r.package_snapshot || {},
  partySnapshot: r.party_snapshot || null,
  freebiesEligible: r.freebies_eligible !== false,
  motifName: r.motif_name,
  eventDate: r.event_date,
  venue: r.venue,
  guestCount: r.guest_count,
  totalAmount: Number(r.total_amount),
  downPaymentPaid: Number(r.down_payment_paid),
  addOns: Number(r.add_ons_amount || 0),
  sizingStatus: r.sizing_status || 'Names Only',
  status: r.status,
  assignedStaff: r.assigned_staff,
  assignedStaffId: r.assigned_staff_id || null,
});

export async function fetchBookings() {
  const { data, error } = await supabase
    .from('bookings')
    .select('*')
    .order('created_at', { ascending: true });
  if (error) return { error, bookings: [] };
  return { bookings: data.map(fromRow) };
}

export async function createBooking(b) {
  const { data: sessionData } = await supabase.auth.getSession();
  const authUser = sessionData?.session?.user;
  if (!authUser) return { error: { message: 'You are not logged in.' } };

  // The price, package name, inclusions and party sizes are filled in by the database
  const { data, error } = await supabase
    .from('bookings')
    .insert({
      user_id: authUser.id,
      package_id: b.packageId,
      client_name: b.clientName,
      event_type: b.eventType,
      package_name: b.packageName,
      motif_name: b.motifName,
      event_date: b.eventDate,
      venue: b.venue,
      guest_count: b.guestCount,
      total_amount: b.totalAmount,
      down_payment_paid: b.downPaymentPaid,
      status: b.status,
      assigned_staff: b.assignedStaff,
    })
    .select()
    .single();
  if (error) return { error };
  return { booking: fromRow(data) };
}

export async function updateBooking(dbId, fields) {
  const row = {};
  if (fields.status !== undefined) row.status = fields.status;
  // The coordinator's name is filled in by the database from the staff account
  if (fields.assignedStaffId !== undefined) row.assigned_staff_id = fields.assignedStaffId;
  if (fields.downPaymentPaid !== undefined) row.down_payment_paid = fields.downPaymentPaid;
  if (fields.addOns !== undefined) row.add_ons_amount = fields.addOns;
  if (fields.sizingStatus !== undefined) row.sizing_status = fields.sizingStatus;
  if (fields.freebiesEligible !== undefined) row.freebies_eligible = fields.freebiesEligible;

  const { data, error } = await supabase
    .from('bookings')
    .update(row)
    .eq('id', dbId)
    .select()
    .single();
  if (error) return { error };
  return { booking: fromRow(data) };
}