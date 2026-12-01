import React from 'react';
import { StyleSheet, View, Text, TouchableOpacity } from 'react-native';
import { COLORS } from '../theme';
import Page from '../components/Page';
import InclusionsView from '../components/InclusionsView';
import { useCatalog } from '../CatalogContext';
import { useResponsive } from '../useResponsive';

export default function PackageDetailsScreen({ package: pkg, onNavigate, onBack }) {
  const { isDesktop } = useResponsive();
  const { categories } = useCatalog();
  const cat = categories.find((c) => c.id === pkg.categoryId);

  const summary = (
    <View style={styles.card}>
      <Text style={styles.cat}>
        {cat ? `${cat.icon} ` : ''}
        {pkg.categoryName}
      </Text>
      <Text style={styles.name}>{pkg.name}</Text>
      <Text style={styles.price}>₱{pkg.price.toLocaleString()}</Text>
      {pkg.guestCapacity ? <Text style={styles.meta}>👥 {pkg.guestCapacity} pax / guests</Text> : null}
      <TouchableOpacity style={styles.bookBtn} onPress={() => onNavigate('BOOKING', { package: pkg })}>
        <Text style={styles.bookText}>Book this Package</Text>
      </TouchableOpacity>
    </View>
  );

  const details = (
    <View style={styles.card}>
      {pkg.description ? <Text style={styles.desc}>{pkg.description}</Text> : null}
      <Text style={styles.sectionTitle}>Package Inclusions</Text>
      <InclusionsView inclusions={pkg.inclusions} />
    </View>
  );

  return (
    <Page maxWidth={1000}>
      <TouchableOpacity onPress={onBack} style={styles.backBtn}>
        <Text style={styles.back}>‹ Back to Packages</Text>
      </TouchableOpacity>

      {isDesktop ? (
        <View style={styles.twoCol}>
          <View style={styles.left}>{summary}</View>
          <View style={styles.right}>{details}</View>
        </View>
      ) : (
        <View>
          {summary}
          {details}
        </View>
      )}
      <View style={{ height: 30 }} />
    </Page>
  );
}

const styles = StyleSheet.create({
  backBtn: { marginTop: 4, marginBottom: 8 },
  back: { fontSize: 16, color: COLORS.rose, fontWeight: 'bold' },
  twoCol: { flexDirection: 'row', gap: 16, alignItems: 'flex-start' },
  left: { width: '34%' },
  right: { flex: 1 },
  card: { backgroundColor: COLORS.white, borderRadius: 16, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: COLORS.soft },
  cat: { fontSize: 12, fontWeight: 'bold', color: COLORS.blush, textTransform: 'uppercase', textAlign: 'center' },
  name: { fontSize: 22, fontWeight: 'bold', color: COLORS.plum, textAlign: 'center', marginTop: 2 },
  price: { fontSize: 26, fontWeight: 'bold', color: COLORS.rose, textAlign: 'center', marginVertical: 4 },
  meta: { fontSize: 14, color: COLORS.gray, textAlign: 'center' },
  bookBtn: { backgroundColor: COLORS.rose, borderRadius: 12, paddingVertical: 12, alignItems: 'center', marginTop: 14 },
  bookText: { color: COLORS.white, fontWeight: 'bold', fontSize: 16 },
  desc: { fontSize: 14, color: COLORS.plum, lineHeight: 20, marginBottom: 12 },
  sectionTitle: { fontSize: 17, fontWeight: 'bold', color: COLORS.plum, marginBottom: 8 },
});