import React, { useState } from 'react';
import { StyleSheet, View, Text, TouchableOpacity } from 'react-native';
import { COLORS } from '../theme';
import { EVENT_CATEGORIES } from '../data';
import Page from '../components/Page';
import { useResponsive, colWidth } from '../useResponsive';
import { listInclusions } from '../inclusions';

export default function PackageCatalogScreen({ packages = [], onNavigate }) {
  const { isWide, isDesktop } = useResponsive();
  const [cat, setCat] = useState('ALL');
  const cols = isDesktop ? 3 : isWide ? 2 : 1;

  const list = packages.filter((p) => p.isActive && (cat === 'ALL' || p.categoryId === cat));
  const iconFor = (id) => (EVENT_CATEGORIES.find((c) => c.id === id) || {}).icon || '🎉';

  return (
    <Page maxWidth={1100}>
      <TouchableOpacity onPress={() => onNavigate('DASHBOARD')} style={styles.backBtn}>
        <Text style={styles.back}>‹ Back to Dashboard</Text>
      </TouchableOpacity>

      <Text style={styles.header}>Browse Packages</Text>
      <Text style={styles.subHeader}>Pick the celebration you are planning.</Text>

      <View style={styles.chipRow}>
        <TouchableOpacity style={[styles.chip, cat === 'ALL' && styles.chipActive]} onPress={() => setCat('ALL')}>
          <Text style={[styles.chipText, cat === 'ALL' && styles.chipTextActive]}>All</Text>
        </TouchableOpacity>
        {EVENT_CATEGORIES.map((c) => (
          <TouchableOpacity key={c.id} style={[styles.chip, cat === c.id && styles.chipActive]} onPress={() => setCat(c.id)}>
            <Text style={[styles.chipText, cat === c.id && styles.chipTextActive]}>
              {c.icon} {c.name.replace(' Packages', '')}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {list.length === 0 ? (
        <Text style={styles.empty}>No packages available here yet. Please check back soon.</Text>
      ) : (
        <View style={styles.grid}>
          {list.map((p) => {
            const l = listInclusions(p.inclusions);
            return (
              <TouchableOpacity
                key={p.id}
                style={[styles.card, { width: colWidth(cols) }]}
                activeOpacity={0.85}
                onPress={() => onNavigate('PACKAGE_DETAILS', p)}
              >
                <View style={styles.band}>
                  <Text style={styles.bandIcon}>{iconFor(p.categoryId)}</Text>
                </View>
                <View style={styles.body}>
                  <Text style={styles.cat}>{p.categoryName}</Text>
                  <Text style={styles.name}>{p.name}</Text>
                  <Text style={styles.price}>₱{p.price.toLocaleString()}</Text>
                  {p.guestCapacity ? <Text style={styles.meta}>Up to {p.guestCapacity} guests</Text> : null}
                  <Text style={styles.meta}>
                    ✓ {l.included.length} inclusions{l.freebies.length ? ` · 🎁 ${l.freebies.length} freebies` : ''}
                  </Text>
                  <Text style={styles.hint}>View details ›</Text>
                </View>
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
  subHeader: { fontSize: 14, color: COLORS.gray, marginTop: 4, marginBottom: 16 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 18 },
  chip: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 16, backgroundColor: COLORS.soft },
  chipActive: { backgroundColor: COLORS.rose },
  chipText: { fontSize: 13, fontWeight: '600', color: COLORS.plum },
  chipTextActive: { color: COLORS.white },
  empty: { fontSize: 14, color: COLORS.gray, fontStyle: 'italic', paddingVertical: 30 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  card: { backgroundColor: COLORS.white, borderRadius: 18, overflow: 'hidden', borderWidth: 1, borderColor: COLORS.soft },
  band: { backgroundColor: COLORS.soft, alignItems: 'center', justifyContent: 'center', paddingVertical: 26 },
  bandIcon: { fontSize: 44 },
  body: { padding: 16 },
  cat: { fontSize: 11, fontWeight: 'bold', color: COLORS.blush, textTransform: 'uppercase' },
  name: { fontSize: 18, fontWeight: 'bold', color: COLORS.plum, marginTop: 2 },
  price: { fontSize: 20, fontWeight: 'bold', color: COLORS.rose, marginVertical: 6 },
  meta: { fontSize: 13, color: COLORS.gray, marginTop: 2 },
  hint: { fontSize: 13, color: COLORS.rose, fontWeight: '600', marginTop: 12 },
});