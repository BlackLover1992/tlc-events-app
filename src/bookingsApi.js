import { supabase } from './supabase';

const fromRow = (r) => ({
  id: `BK-${1000 + r.id}`,
  clientName: r.client_name,
  eventType: r.event_type,
  packageName: r.package_name,
  motifName: r.motif_name,
  eventDate: r.event_date,
  venue: r.venue,
  guestCount: r.guest_count,
  totalAmount: Number(r.total_amount),
  downPaymentPaid: Number(r.down_payment_paid),
  status: r.status,
  assignedStaff: r.assigned_staff,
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
  const { data, error } = await supabase
    .from('bookings')
    .insert({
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