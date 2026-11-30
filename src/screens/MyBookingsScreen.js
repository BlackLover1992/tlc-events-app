import React from 'react';
import { StyleSheet, View, Text, TouchableOpacity } from 'react-native';
import { COLORS } from '../theme';
import Page from '../components/Page';
import { useResponsive, colWidth } from '../useResponsive';

const STATUS_COLORS = {
  'New Inquiry': '#C98A1B',
  'Confirmed': '#3A8F5C',
  'In Preparation': '#3B78B5',
  'Completed': '#7A7A7A',
  'Cancelled': '#B04A4A',
};

const prettyDate = (iso) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

const footerText = (status) => {
  if (status === 'Confirmed' || status === 'In Preparation') return '👗 Add sizing & measurements ›';
  if (status === 'Completed') return 'View details & sizing ›';
  return 'View details ›';
};

export default function MyBookingsScreen({ bookings, onNavigate }) {
  const { isWide, isDesktop } = useResponsive();
  const cols = isDesktop ? 3 : isWide ? 2 : 1;
  const mine = [...bookings].reverse();

  return (
    <Page maxWidth={1100}>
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
        <View style={styles.grid}>
          {mine.map((b) => {
            const color = STATUS_COLORS[b.status] || COLORS.gray;
            return (
              <TouchableOpacity
                key={b.id}
                style={[styles.card, { width: colWidth(cols) }]}
                onPress={() => onNavigate('MY_BOOKING_DETAIL', b)}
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
                <Text style={styles.hint}>{footerText(b.status)}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      )}
    </Page>
  );
}

const styles = StyleSheet.create({
  backBtn: { marginTop: 4, marginBottom: 10 },
  back: { fontSize: 16, color: COLORS.rose, fontWeight: 'bold' },
  header: { fontSize: 26, fontWeight: 'bold', color: COLORS.plum },
  subHeader: { fontSize: 14, color: COLORS.gray, marginTop: 4, marginBottom: 20 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  card: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.soft,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  bookingId: { fontSize: 13, color: COLORS.gray, fontWeight: '600' },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  badgeText: { color: 'white', fontSize: 12, fontWeight: 'bold' },
  pkgName: { fontSize: 18, fontWeight: 'bold', color: COLORS.plum, marginBottom: 4 },
  meta: { fontSize: 14, color: COLORS.gray, marginTop: 2 },
  hint: { fontSize: 13, color: COLORS.rose, fontWeight: '600', marginTop: 12 },
  empty: { alignItems: 'center', paddingVertical: 50 },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyTitle: { fontSize: 18, fontWeight: 'bold', color: COLORS.plum },
  emptySub: { fontSize: 14, color: COLORS.gray, textAlign: 'center', marginTop: 6, marginBottom: 20 },
  btn: { backgroundColor: COLORS.rose, paddingVertical: 14, paddingHorizontal: 28, borderRadius: 10 },
  btnText: { color: 'white', fontWeight: 'bold', fontSize: 16 },
});