import React, { useState } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, ScrollView, Image } from 'react-native';
import { COLORS } from '../theme';
import { EVENT_CATEGORIES, PACKAGES } from '../data';

export default function PackageCatalogScreen({ onNavigate }) {
  const [selectedCategory, setSelectedCategory] = useState(null);

  const filteredPackages = selectedCategory
    ? PACKAGES.filter((p) => p.categoryId === selectedCategory.id)
    : [];

  const handleBack = () => {
    if (selectedCategory) {
      setSelectedCategory(null);
    } else {
      onNavigate('DASHBOARD');
    }
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Top Navigation */}
      <TouchableOpacity style={styles.backBtn} onPress={handleBack}>
        <Text style={styles.backText}>
          {selectedCategory ? '‹ Back to Categories' : '‹ Back to Dashboard'}
        </Text>
      </TouchableOpacity>

      {/* Screen Title */}
      <View style={styles.header}>
        <Text style={styles.title}>
          {selectedCategory ? selectedCategory.name : 'Event Categories'}
        </Text>
        <Text style={styles.subtitle}>
          {selectedCategory
            ? 'Choose a package for your celebration'
            : 'Select a category to explore available packages'}
        </Text>
      </View>

      {/* VIEW 1: Main Event Categories */}
      {!selectedCategory && (
        <View style={styles.categoryGrid}>
          {EVENT_CATEGORIES.map((cat) => (
            <TouchableOpacity
              key={cat.id}
              style={styles.categoryCard}
              onPress={() => setSelectedCategory(cat)}
            >
              <Text style={styles.categoryIcon}>{cat.icon}</Text>
              <View style={styles.categoryInfo}>
                <Text style={styles.categoryTitle}>{cat.name}</Text>
                <Text style={styles.categoryDesc}>{cat.description}</Text>
              </View>
              <Text style={styles.arrowText}>›</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* VIEW 2: Packages inside the selected category */}
      {selectedCategory && (
        <View style={styles.packageList}>
          {filteredPackages.length === 0 ? (
            <Text style={styles.emptyText}>
              No packages available in this category yet.
            </Text>
          ) : (
            filteredPackages.map((pkg) => (
              <TouchableOpacity
                key={pkg.id}
                style={styles.card}
                onPress={() => onNavigate('PACKAGE_DETAILS', pkg)}
              >
                <Image style={styles.image} source={{ uri: pkg.image }} />
                <View style={styles.cardContent}>
                  <View style={styles.row}>
                    <Text style={styles.categoryTag}>{pkg.categoryName}</Text>
                    <Text style={styles.price}>₱{pkg.price.toLocaleString()}</Text>
                  </View>
                  <Text style={styles.name}>{pkg.name}</Text>
                  <Text style={styles.capacity}>Up to {pkg.guestCapacity} guests</Text>
                  <Text style={styles.btn}>Select Package ›</Text>
                </View>
              </TouchableOpacity>
            ))
          )}
        </View>
      )}

      <View style={styles.bottomSpacer} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.pearl, padding: 16 },
  backBtn: { paddingVertical: 12, marginTop: 10, alignItems: 'flex-start' },
  backText: { fontSize: 15, color: COLORS.rose, fontWeight: 'bold' },
  header: { marginBottom: 20 },
  title: { fontSize: 26, fontWeight: 'bold', color: COLORS.plum },
  subtitle: { fontSize: 14, color: COLORS.gray, marginTop: 4 },

  categoryGrid: { gap: 14 },
  categoryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 18,
    padding: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  categoryIcon: { fontSize: 32, marginRight: 16 },
  categoryInfo: { flex: 1 },
  categoryTitle: { fontSize: 18, fontWeight: 'bold', color: COLORS.plum, marginBottom: 4 },
  categoryDesc: { fontSize: 12, color: COLORS.gray },
  arrowText: { fontSize: 24, color: COLORS.rose, fontWeight: 'bold' },

  packageList: { gap: 16 },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  image: { width: '100%', height: 180 },
  cardContent: { padding: 16 },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  categoryTag: { fontSize: 12, fontWeight: 'bold', color: COLORS.blush, textTransform: 'uppercase' },
  price: { fontSize: 17, fontWeight: 'bold', color: COLORS.rose },
  name: { fontSize: 19, fontWeight: 'bold', color: COLORS.plum, marginBottom: 4 },
  capacity: { fontSize: 13, color: COLORS.gray, marginBottom: 12 },
  btn: { fontSize: 14, fontWeight: 'bold', color: COLORS.rose },
  emptyText: { textAlign: 'center', color: COLORS.gray, fontSize: 15, marginTop: 30 },
  bottomSpacer: { height: 80 },
});