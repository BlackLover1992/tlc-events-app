import React from 'react';
import { StyleSheet, View, Text, TouchableOpacity } from 'react-native';
import { COLORS } from '../theme';
import { useResponsive } from '../useResponsive';

export default function StaffTabs({ user, route, pendingRentals, onNavigate }) {
  const { isWide } = useResponsive();
  const home = user.role === 'Admin' ? 'ADMIN_DASHBOARD' : 'STAFF_DASHBOARD';
  const tabs = [
    { key: home, label: 'Dashboard' },
    { key: 'RENTALS_MANAGE', label: `Rentals${pendingRentals ? ` (${pendingRentals})` : ''}` },
  ];

  return (
    <View style={[styles.bar, { paddingHorizontal: isWide ? 32 : 16 }]}>
      <View style={styles.inner}>
        {tabs.map((t) => (
          <TouchableOpacity
            key={t.key}
            style={[styles.tab, route === t.key && styles.tabOn]}
            onPress={() => onNavigate(t.key)}
          >
            <Text style={[styles.text, route === t.key && styles.textOn]}>{t.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { backgroundColor: COLORS.white, borderBottomWidth: 1, borderBottomColor: COLORS.soft, paddingVertical: 8 },
  inner: { flexDirection: 'row', gap: 8, width: '100%', maxWidth: 1200, alignSelf: 'center' },
  tab: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 12, backgroundColor: COLORS.soft },
  tabOn: { backgroundColor: COLORS.rose },
  text: { fontSize: 13, fontWeight: 'bold', color: COLORS.plum },
  textOn: { color: COLORS.white },
});