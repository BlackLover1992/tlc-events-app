import React from 'react';
import { StyleSheet, View, Text, TouchableOpacity } from 'react-native';
import { COLORS } from '../theme';
import Page from '../components/Page';
import SizingPanel from '../components/SizingPanel';
import InclusionsView from '../components/InclusionsView';
import { useResponsive } from '../useResponsive';

const STATUS_COLORS = {
  'New Inquiry': '#C98A1B',
  'Confirmed': '#3A8F5C',
  'In Preparation': '#3B78B5',
  'Completed': '#7A7A7A',
  'Cancelled': '#B04A4A',
};

const peso = (n) => `₱${Number(n).toLocaleString()}`;

const prettyDate = (iso) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

function Detail({ label, value }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

export default function MyBookingDetailScreen({ booking: initial, bookings, onNavigate }) {
  const { isDesktop } = useResponsive();

  // Always use the freshest copy of the booking (its status may have just changed)
  const booking = bookings.find((b) => b.dbId === initial.dbId) || initial;
  const color = STATUS_COLORS[booking.status] || COLORS.gray;
  const addOns = booking.addOns || 0;
  const balance = booking.totalAmount + addOns - booking.downPaymentPaid;

  return (
    <Page maxWidth={1100}>
      <TouchableOpacity onPress={() => onNavigate('MY_BOOKINGS')} style={styles.backBtn}>
        <Text style={styles.back}>‹ Back to My Bookings</Text>
      </TouchableOpacity>

      <View style={isDesktop ? styles.twoCol : null}>
        {/* LEFT: booking summary and package inclusions */}
        <View style={isDesktop ? styles.leftCol : null}>
          <View style={styles.card}>
            <View style={styles.row}>
              <Text style={styles.bookingId}>{booking.id}</Text>
              <View style={[styles.badge, { backgroundColor: color }]}>
                <Text style={styles.badgeText}>{booking.status}</Text>
              </View>
            </View>
            <Text style={styles.pkgName}>{booking.packageName}</Text>
            <Text style={styles.meta}>{booking.eventType}</Text>
            <Text style={styles.meta}>📅 {prettyDate(booking.eventDate)}</Text>

            <View style={styles.details}>
              <Detail label="Motif" value={booking.motifName} />
              <Detail label="Venue" value={booking.venue} />
              <Detail
                label="Guests"
                value={booking.guestCount ? String(booking.guestCount) : 'To be confirmed'}
              />
              <Detail label="Assigned staff" value={booking.assignedStaff} />
              <Detail label="Total" value={peso(booking.totalAmount)} />
              {addOns > 0 ? <Detail label="Add-ons" value={peso(addOns)} /> : null}
              <Detail label="Paid" value={peso(booking.downPaymentPaid)} />
              <Detail label="Balance" value={peso(balance)} />
            </View>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardHeading}>Package Inclusions</Text>
            <InclusionsView
              inclusions={booking.snapshot}
              eligible={booking.freebiesEligible}
              emptyText="No inclusions were recorded for this booking."
            />
          </View>
        </View>

        {/* RIGHT: sizing & measurements */}
        <View style={isDesktop ? styles.rightCol : null}>
          <SizingPanel booking={booking} viewerRole="Client" />
        </View>
      </View>

      <View style={{ height: 40 }} />
    </Page>
  );
}

const styles = StyleSheet.create({
  backBtn: { marginTop: 4, marginBottom: 10 },
  back: { fontSize: 16, color: COLORS.rose, fontWeight: 'bold' },

  twoCol: { flexDirection: 'row', gap: 24, alignItems: 'flex-start' },
  leftCol: { width: '36%' },
  rightCol: { flex: 1 },

  card: { backgroundColor: 'white', borderRadius: 16, padding: 18, marginBottom: 20, borderWidth: 1, borderColor: COLORS.soft },
  cardHeading: { fontSize: 18, fontWeight: 'bold', color: COLORS.plum, marginBottom: 10 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  bookingId: { fontSize: 13, color: COLORS.gray, fontWeight: '600' },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  badgeText: { color: 'white', fontSize: 12, fontWeight: 'bold' },
  pkgName: { fontSize: 20, fontWeight: 'bold', color: COLORS.plum, marginBottom: 4 },
  meta: { fontSize: 14, color: COLORS.gray, marginTop: 2 },
  details: { marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: COLORS.soft },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  detailLabel: { fontSize: 14, color: COLORS.gray },
  detailValue: { fontSize: 14, color: COLORS.plum, fontWeight: '600', flexShrink: 1, textAlign: 'right', marginLeft: 12 },
});