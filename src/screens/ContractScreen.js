import React from 'react';
import { StyleSheet, View, Text, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { COLORS } from '../theme';

export default function ContractScreen({ data, user, onNavigate }) {
  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 60 }}>
      <TouchableOpacity style={styles.backBtn} onPress={() => onNavigate('DASHBOARD')}>
        <Text style={styles.backText}>Done</Text>
      </TouchableOpacity>

      <View style={styles.content}>
        <View style={styles.contractPaper}>
          <View style={styles.contractHeader}>
            <Text style={styles.contractBrand}>TLC</Text>
            <Text style={styles.contractSub}>Events and Party Needs Shop</Text>
          </View>
          <Text style={styles.contractTitle}>EVENT SERVICES CONTRACT</Text>
          <Text style={styles.contractNo}>Contract No: TLC-2025-{Math.floor(1000 + Math.random() * 9000)}</Text>

          <View style={styles.divider} />

          <Text style={styles.label}>Client</Text>
          <Text style={styles.value}>{data.clientName}</Text>
          <Text style={styles.label}>Event Date</Text>
          <Text style={styles.value}>{data.eventDate}</Text>
          <Text style={styles.label}>Package</Text>
          <Text style={styles.value}>{data.package.name}</Text>
          <Text style={styles.label}>Motif</Text>
          <Text style={styles.value}>{data.motif.name}</Text>
          <Text style={styles.label}>Venue</Text>
          <Text style={styles.value}>{data.venue}</Text>
          <Text style={styles.label}>Guests</Text>
          <Text style={styles.value}>{data.guests}</Text>

          <View style={styles.divider} />

          <Text style={styles.label}>Total Quotation</Text>
          <Text style={styles.total}>₱{data.package.price.toLocaleString()}</Text>
          <Text style={styles.label}>Down Payment Required</Text>
          <Text style={styles.total}>₱{(data.package.price * 0.5).toLocaleString()}</Text>
          <Text style={styles.note}>The down payment is non-refundable and confirms your reservation.</Text>

          <View style={styles.divider} />

          <Text style={styles.footerText}>This is a prototype contract preview. In production, this will generate a secure PDF.</Text>
        </View>

        <View style={styles.buttonRow}>
          <TouchableOpacity style={styles.pdfBtn} onPress={() => Alert.alert('PDF Download', 'Contract PDF would download here in the real app.')}>
            <Text style={styles.pdfText}>Download Contract (PDF)</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.pearl },
  backBtn: { padding: 16, alignItems: 'flex-start' },
  backText: { fontSize: 15, color: COLORS.rose, fontWeight: 'bold' },
  content: { padding: 20, alignItems: 'center' },
  contractPaper: { backgroundColor: COLORS.white, width: '100%', borderRadius: 20, padding: 24, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.15, shadowRadius: 12, elevation: 6 },
  contractHeader: { alignItems: 'center', marginBottom: 16 },
  contractBrand: { fontSize: 40, fontWeight: 'bold', color: COLORS.rose },
  contractSub: { fontSize: 14, color: COLORS.plum, marginTop: -6 },
  contractTitle: { fontSize: 17, fontWeight: 'bold', color: COLORS.plum, textAlign: 'center', marginBottom: 16 },
  contractNo: { fontSize: 13, color: COLORS.gray, textAlign: 'center', marginBottom: 14 },
  divider: { height: 1, backgroundColor: COLORS.soft, marginVertical: 14 },
  label: { fontSize: 13, fontWeight: 'bold', color: COLORS.blush, marginBottom: 4 },
  value: { fontSize: 15, color: COLORS.plum, marginBottom: 14, fontWeight: '600' },
  total: { fontSize: 16, fontWeight: 'bold', color: COLORS.rose, marginBottom: 10 },
  note: { fontSize: 12, color: COLORS.gray, fontStyle: 'italic', marginBottom: 18 },
  footerText: { fontSize: 11, color: COLORS.gray, textAlign: 'center', marginTop: 14 },
  buttonRow: { width: '100%', justifyContent: 'center', marginTop: 12 },
  pdfBtn: { backgroundColor: COLORS.soft, borderRadius: 14, padding: 16, alignItems: 'center', width: '100%' },
  pdfText: { color: COLORS.plum, fontWeight: 'bold', fontSize: 15 },
});