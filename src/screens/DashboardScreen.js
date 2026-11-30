import React from 'react';
import { StyleSheet, View, Text, TouchableOpacity } from 'react-native';
import { COLORS } from '../theme';
import { showAlert } from '../notify';
import Page from '../components/Page';
import { useResponsive } from '../useResponsive';

export default function DashboardScreen({ user, onNavigate }) {
  const { isWide } = useResponsive();

  return (
    <Page maxWidth={1000}>
      {!isWide && (
        <View style={styles.header}>
          <View style={styles.brandBox}>
            <Text style={styles.brandName}>TLC</Text>
            <Text style={styles.brandSub}>Client Portal</Text>
          </View>
          <TouchableOpacity style={styles.logoutBtn} onPress={() => onNavigate('LOGIN')}>
            <Text style={styles.logoutText}>Logout</Text>
          </TouchableOpacity>
        </View>
      )}

      <View style={[styles.welcome, isWide && styles.welcomeWide]}>
        <Text style={[styles.greeting, isWide && styles.greetingWide]}>Hello, {user.name}!</Text>
        <Text style={styles.subtitle}>What would you like to do today?</Text>
      </View>

      <View style={[styles.grid, isWide && styles.gridWide]}>
        <TouchableOpacity style={[styles.card, isWide && styles.cardWide]} onPress={() => onNavigate('PACKAGES')}>
          <Text style={styles.cardIcon}>📦</Text>
          <Text style={styles.cardTitle}>Browse Packages</Text>
          <Text style={styles.cardSub}>Weddings, Debuts, Baptisms</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.card, isWide && styles.cardWide]} onPress={() => onNavigate('MY_BOOKINGS')}>
          <Text style={styles.cardIcon}>📅</Text>
          <Text style={styles.cardTitle}>My Bookings</Text>
          <Text style={styles.cardSub}>View your events and sizing</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.card, isWide && styles.cardWide]}
          onPress={() => showAlert('Coming Soon', 'Rentals screen will be in Phase 2')}
        >
          <Text style={styles.cardIcon}>🎀</Text>
          <Text style={styles.cardTitle}>Rentals</Text>
          <Text style={styles.cardSub}>Gowns and formal wear</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.emptySpace} />
    </Page>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  brandBox: { alignItems: 'flex-start' },
  brandName: { fontSize: 40, fontWeight: 'bold', color: COLORS.rose },
  brandSub: { fontSize: 14, color: COLORS.plum, marginTop: -6 },
  logoutBtn: { padding: 8 },
  logoutText: { color: COLORS.rose, fontWeight: 'bold', fontSize: 14 },
  welcome: { marginBottom: 30 },
  welcomeWide: { marginTop: 16, marginBottom: 36 },
  greeting: { fontSize: 26, fontWeight: 'bold', color: COLORS.plum },
  greetingWide: { fontSize: 34 },
  subtitle: { fontSize: 15, color: COLORS.gray, marginTop: 6 },
  grid: { gap: 16 },
  gridWide: { flexDirection: 'row', gap: 20 },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    padding: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  cardWide: { flex: 1, paddingVertical: 40 },
  cardIcon: { fontSize: 36, marginBottom: 12 },
  cardTitle: { fontSize: 17, fontWeight: 'bold', color: COLORS.plum, marginBottom: 4 },
  cardSub: { fontSize: 13, color: COLORS.gray, textAlign: 'center' },
  emptySpace: { height: 40 },
});