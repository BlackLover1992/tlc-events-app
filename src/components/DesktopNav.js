import React from 'react';
import { StyleSheet, View, Text, TouchableOpacity } from 'react-native';
import { COLORS } from '../theme';
import { showAlert } from '../notify';

const PACKAGE_ROUTES = [
  'PACKAGES',
  'PACKAGE_DETAILS',
  'BOOKING',
  'BOOKING_DETAILS',
  'AGREEMENT',
  'CONTRACT',
];

export default function DesktopNav({ user, route, onNavigate }) {
  const isClient = user.role === 'Client';

  const links = isClient
    ? [
        { label: 'Home', go: () => onNavigate('DASHBOARD'), active: route === 'DASHBOARD' },
        { label: 'Browse Packages', go: () => onNavigate('PACKAGES'), active: PACKAGE_ROUTES.includes(route) },
        {
          label: 'My Bookings',
          go: () => onNavigate('MY_BOOKINGS'),
          active: route === 'MY_BOOKINGS' || route === 'MY_BOOKING_DETAIL',
        },
        {
          label: 'Rentals',
          go: () => showAlert('Coming Soon', 'Rentals screen will be in Phase 2'),
          active: false,
        },
      ]
    : [];

  const roleLabel =
    user.role === 'Admin' ? 'Administrator' : user.role === 'Staff' ? 'Staff' : null;

  return (
    <View style={styles.bar}>
      <View style={styles.inner}>
        <View style={styles.left}>
          <Text style={styles.brand}>TLC</Text>
          {roleLabel ? <Text style={styles.role}>{roleLabel}</Text> : null}
          {links.map((l) => (
            <TouchableOpacity
              key={l.label}
              style={[styles.link, l.active && styles.linkActive]}
              onPress={l.go}
              activeOpacity={0.7}
            >
              <Text style={[styles.linkText, l.active && styles.linkTextActive]}>{l.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.right}>
          <Text style={styles.userName}>{user.name}</Text>
          <TouchableOpacity style={styles.logoutBtn} onPress={() => onNavigate('LOGIN')}>
            <Text style={styles.logoutText}>Logout</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.soft,
    paddingHorizontal: 32,
    paddingVertical: 12,
  },
  inner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    maxWidth: 1200,
    alignSelf: 'center',
  },
  left: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  brand: { fontSize: 28, fontWeight: 'bold', color: COLORS.rose, letterSpacing: 2, marginRight: 12 },
  role: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.plum,
    backgroundColor: COLORS.soft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    overflow: 'hidden',
    marginRight: 8,
  },
  link: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 },
  linkActive: { backgroundColor: COLORS.soft },
  linkText: { color: COLORS.plum, fontWeight: '600', fontSize: 14 },
  linkTextActive: { color: COLORS.rose },
  right: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  userName: { color: COLORS.gray, fontSize: 14 },
  logoutBtn: { paddingVertical: 8, paddingHorizontal: 4 },
  logoutText: { color: COLORS.rose, fontWeight: 'bold', fontSize: 14 },
});