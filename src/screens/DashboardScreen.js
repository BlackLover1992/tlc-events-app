import React from 'react';
import { StyleSheet, View, Text, TouchableOpacity, ScrollView } from 'react-native';
import { COLORS } from '../theme';
import { showAlert } from '../notify';

export default function DashboardScreen({ user, onNavigate }) {
  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <View style={styles.brandBox}>
          <Text style={styles.brandName}>TLC</Text>
          <Text style={styles.brandSub}>Client Portal</Text>
        </View>
        <TouchableOpacity style={styles.logoutBtn} onPress={() => onNavigate('LOGIN')}>
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.welcome}>
        <Text style={styles.greeting}>Hello, {user.name}!</Text>
        <Text style={styles.subtitle}>What would you like to do today?</Text>
      </View>

      <View style={styles.grid}>
        <TouchableOpacity style={styles.card} onPress={() => onNavigate('PACKAGES')}>
          <Text style={styles.cardIcon}>📦</Text>
          <Text style={styles.cardTitle}>Browse Packages</Text>
          <Text style={styles.cardSub}>Weddings, Debuts, Baptisms</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.card} onPress={() => onNavigate('MY_BOOKINGS')}>
          <Text style={styles.cardIcon}>📅</Text>
          <Text style={styles.cardTitle}>My Bookings</Text>
          <Text style={styles.cardSub}>View your events</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.card}
          onPress={() => showAlert('Coming Soon', 'Sizing screen will be in Phase 2')}
        >
          <Text style={styles.cardIcon}>👗</Text>
          <Text style={styles.cardTitle}>Sizing & Measurements</Text>
          <Text style={styles.cardSub}>Party member attire</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.card}
          onPress={() => showAlert('Coming Soon', 'Rentals screen will be in Phase 2')}
        >
          <Text style={styles.cardIcon}>🎀</Text>
          <Text style={styles.cardTitle}>Rentals</Text>
          <Text style={styles.cardSub}>Gowns and formal wear</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.emptySpace} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.pearl, padding: 20 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  brandBox: { alignItems: 'flex-start' },
  brandName: { fontSize: 40, fontWeight: 'bold', color: COLORS.rose },
  brandSub: { fontSize: 14, color: COLORS.plum, marginTop: -6 },
  logoutBtn: { padding: 8 },
  logoutText: { color: COLORS.rose, fontWeight: 'bold', fontSize: 14 },
  welcome: { marginBottom: 30 },
  greeting: { fontSize: 26, fontWeight: 'bold', color: COLORS.plum },
  subtitle: { fontSize: 15, color: COLORS.gray, marginTop: 6 },
  grid: { gap: 16 },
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
  cardIcon: { fontSize: 36, marginBottom: 12 },
  cardTitle: { fontSize: 17, fontWeight: 'bold', color: COLORS.plum, marginBottom: 4 },
  cardSub: { fontSize: 13, color: COLORS.gray, textAlign: 'center' },
  emptySpace: { height: 40 },
});