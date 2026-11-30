import React from 'react';
import { StyleSheet, View, Text, TouchableOpacity, ScrollView, Image } from 'react-native';
import { COLORS } from '../theme';

export default function PackageDetailsScreen({ package: pkg, onNavigate, onBack }) {
  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <TouchableOpacity style={styles.backBtn} onPress={onBack}>
        <Text style={styles.backText}>Back to Packages</Text>
      </TouchableOpacity>

      <Image style={styles.image} source={{ uri: pkg.image }} />

      <View style={styles.content}>
        <Text style={styles.category}>{pkg.category}</Text>
        <Text style={styles.name}>{pkg.name}</Text>
        <Text style={styles.price}>₱{pkg.price.toLocaleString()}</Text>
        <Text style={styles.description}>{pkg.description}</Text>

        <TouchableOpacity 
          style={styles.bookBtn} 
          onPress={() => onNavigate('BOOKING', { package: pkg })}
        >
          <Text style={styles.bookBtnText}>Select Date & Motif</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.pearl },
  backBtn: { padding: 16 },
  backText: { fontSize: 15, color: COLORS.rose, fontWeight: 'bold' },
  image: { width: '100%', height: 250 },
  content: { padding: 20 },
  category: { fontSize: 13, fontWeight: 'bold', color: COLORS.blush, textTransform: 'uppercase' },
  name: { fontSize: 24, fontWeight: 'bold', color: COLORS.plum, marginBottom: 10 },
  price: { fontSize: 18, fontWeight: 'bold', color: COLORS.rose, marginBottom: 10 },
  description: { fontSize: 14, color: COLORS.gray, lineHeight: 22, marginBottom: 20 },
  bookBtn: { backgroundColor: COLORS.rose, borderRadius: 14, padding: 18, alignItems: 'center' },
  bookBtnText: { color: COLORS.white, fontWeight: 'bold', fontSize: 16 },
});