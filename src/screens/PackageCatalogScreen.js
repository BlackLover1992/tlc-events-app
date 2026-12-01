import React, { useState } from 'react';
import { StyleSheet, View, Text, TouchableOpacity } from 'react-native';
import { COLORS } from '../theme';
import Page from '../components/Page';
import { useCatalog } from '../CatalogContext';
import { useResponsive, colWidth } from '../useResponsive';
import { listInclusions } from '../inclusions';

export default function PackageCatalogScreen({ packages = [], onNavigate }) {
  const { isWide, isDesktop } = useResponsive();
  const { categories } = useCatalog();
  const [cat, setCat] = useState('ALL');
  const cols = isDesktop ? 3 : isWide ? 2 : 1;

  const catMap = {};
  categories.forEach((c) => {
    catMap[c.id] = c;
  });

  // Hidden packages and packages in hidden categories are not shown to clients
  const visible = packages.filter((p) => p.isActive && (!catMap[p.categoryId] || catMap[p.categoryId].isActive));
  const tabs = categories.filter((c) => c.isActive && visible.some((p) => p.categoryId === c.id));
  const list = visible.filter((p) => cat === 'ALL' || p.categoryId === cat);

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
        {tabs.map((c) => (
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
            const c = catMap[p.categoryId];
            return (
              <TouchableOpacity
                key={p.id}
                style={[styles.card, { width: colWidth(cols) }]}
                activeOpacity={0.85}
                onPress={() => onNavigate('PACKAGE_DETAILS', p)}
              >
                <View style={styles.head}>
                  <Text style={styles.name}>{p.name}</Text>
                  <Text style={styles.price}>₱{p.price.toLocaleString()}</Text>
                  {p.guestCapacity ? <Text style={styles.pax}>👥 {p.guestCapacity} pax / guests</Text> : null}
                </View>
                <View style={styles.body}>
                  <Text style={styles.cat}>
                    {c ? `${c.icon} ` : ''}
                    {p.categoryName}
                  </Text>
                  {p.description ? (
                    <Text style={styles.desc} numberOfLines={3}>{p.description}</Text>
                  ) : null}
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
  backBtn: { marginTop: 4, marginBottom: 8 },
  back: { fontSize: 16, color: COLORS.rose, fontWeight: 'bold' },
  header: { fontSize: 26, fontWeight: 'bold', color: COLORS.plum },
  subHeader: { fontSize: 14, color: COLORS.gray, marginTop: 2, marginBottom: 12 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 16, backgroundColor: COLORS.soft },
  chipActive: { backgroundColor: COLORS.rose },
  chipText: { fontSize: 13, fontWeight: '600', color: COLORS.plum },
  chipTextActive: { color: COLORS.white },
  empty: { fontSize: 14, color: COLORS.gray, fontStyle: 'italic', paddingVertical: 30 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  card: { backgroundColor: COLORS.white, borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: COLORS.soft },
  head: { backgroundColor: COLORS.soft, paddingHorizontal: 14, paddingVertical: 12 },
  name: { fontSize: 18, fontWeight: 'bold', color: COLORS.plum },
  price: { fontSize: 22, fontWeight: 'bold', color: COLORS.rose, marginTop: 2 },
  pax: { fontSize: 13, color: COLORS.plum, marginTop: 2 },
  body: { paddingHorizontal: 14, paddingVertical: 10 },
  cat: { fontSize: 12, fontWeight: 'bold', color: COLORS.blush, textTransform: 'uppercase' },
  desc: { fontSize: 13, color: COLORS.plum, lineHeight: 18, marginTop: 4 },
  meta: { fontSize: 12, color: COLORS.gray, marginTop: 6 },
  hint: { fontSize: 13, color: COLORS.rose, fontWeight: '600', marginTop: 8 },
});