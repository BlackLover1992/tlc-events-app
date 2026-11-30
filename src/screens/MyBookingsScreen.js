import React, { useState } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, ScrollView } from 'react-native';
import { COLORS } from '../theme';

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

export default function MyBookingsScreen({ user, bookings, onNavigate }) {
  const [openId, setOpenId] = useState(null);
  const mine = bookings.filter((b) => b.clientName === user.name);

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 20 }}>
      <TouchableOpacity onPress={() => onNavigate('DASHBOARD')} style={styles.backBtn}>
        <Text style={styles.back}>‹ Back to Dashboard</Text>
      </TouchableOpacity>

      <Text style={styles.header}>My Bookings</Text>
      <Text style={styles.subHeader}>Track your events with TLC.</Text>

      {mine.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyIcon}>📅</Text>
          <Text style={styles.emptyTitle}>No bookings yet</Text>
          <Text style={styles.emptySub}>Browse our packages to start planning your event.</Text>
          <TouchableOpacity style={styles.btn} onPress={() => onNavigate('PACKAGES')}>
            <Text style={styles.btnText}>Browse Packages</Text>
          </TouchableOpacity>
        </View>
      ) : (
        mine.map((b) => {
          const open = openId === b.id;
          const color = STATUS_COLORS[b.status] || COLORS.gray;
          const balance = b.totalAmount - b.downPaymentPaid;
          return (
            <TouchableOpacity
              key={b.id}
              style={styles.card}
              onPress={() => setOpenId(open ? null : b.id)}
              activeOpacity={0.85}
            >
              <View style={styles.row}>
                <Text style={styles.bookingId}>{b.id}</Text>
                <View style={[styles.badge, { backgroundColor: color }]}>
                  <Text style={styles.badgeText}>{b.status}</Text>
                </View>
              </View>
              <Text style={styles.pkgName}>{b.packageName}</Text>
              <Text style={styles.meta}>{b.eventType}</Text>
              <Text style={styles.meta}>📅 {prettyDate(b.eventDate)}</Text>

              {open && (
                <View style={styles.details}>
                  <Detail label="Motif" value={b.motifName} />
                  <Detail label="Venue" value={b.venue} />
                  <Detail
                    label="Guests"
                    value={b.guestCount ? String(b.guestCount) : 'To be confirmed'}
                  />
                  <Detail label="Assigned staff" value={b.assignedStaff} />
                  <Detail label="Total" value={peso(b.totalAmount)} />
                  <Detail label="Paid" value={peso(b.downPaymentPaid)} />
                  <Detail label="Balance" value={peso(balance)} />
                </View>
              )}
              <Text style={styles.hint}>{open ? 'Tap to hide details' : 'Tap for details'}</Text>
            </TouchableOpacity>
          );
        })
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.pearl },
  backBtn: { marginTop: 20, marginBottom: 10 },
  back: { fontSize: 16, color: COLORS.rose, fontWeight: 'bold' },
  header: { fontSize: 26, fontWeight: 'bold', color: COLORS.plum },
  subHeader: { fontSize: 14, color: COLORS.gray, marginTop: 4, marginBottom: 20 },
  card: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 18,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: COLORS.soft,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  bookingId: { fontSize: 13, color: COLORS.gray, fontWeight: '600' },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  badgeText: { color: 'white', fontSize: 12, fontWeight: 'bold' },
  pkgName: { fontSize: 18, fontWeight: 'bold', color: COLORS.plum, marginBottom: 4 },
  meta: { fontSize: 14, color: COLORS.gray, marginTop: 2 },
  details: { marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: COLORS.soft },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  detailLabel: { fontSize: 14, color: COLORS.gray },
  detailValue: { fontSize: 14, fontWeight: 'bold', color: COLORS.plum },
  hint: { fontSize: 12, color: COLORS.gray, marginTop: 8, textAlign: 'center' },
  empty: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 30,
    borderWidth: 1,
    borderColor: COLORS.soft,
  },
  emptyIcon: { fontSize: 40, marginBottom: 12 },
  emptyTitle: { fontSize: 20, fontWeight: 'bold', color: COLORS.plum, marginBottom: 6 },
  emptySub: { fontSize: 14, color: COLORS.gray, textAlign: 'center', marginBottom: 18 },
  btn: { backgroundColor: COLORS.rose, borderRadius: 10, paddingVertical: 12, paddingHorizontal: 20 },
  btnText: { color: 'white', fontSize: 14, fontWeight: 'bold' },
});