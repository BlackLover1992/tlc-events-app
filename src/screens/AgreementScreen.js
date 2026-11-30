import React, { useState } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, ScrollView, TextInput, Alert } from 'react-native';
import { COLORS } from '../theme';

export default function AgreementScreen({ data, user, onNavigate, onBack }) {
  const [terms1, setTerms1] = useState(false);
  const [terms2, setTerms2] = useState(false);
  const [clientName, setClientName] = useState(user.name || '');

  const handleAccept = () => {
    if (!terms1 || !terms2) {
      Alert.alert('Please acknowledge all mandatory clauses');
      return;
    }
    if (!clientName.trim()) {
      Alert.alert('Please enter your full legal name');
      return;
    }
    onNavigate('CONTRACT', { ...data, clientName });
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 80 }}>
      <TouchableOpacity style={styles.backBtn} onPress={onBack}>
        <Text style={styles.backText}>Back to Booking</Text>
      </TouchableOpacity>

      <View style={styles.content}>
        <Text style={styles.section}>Service Agreement</Text>
        <Text style={styles.agreementText}>
          TLC Events and Party Needs Shop agrees to provide event coordination services for the package selected above.
          The down payment is non-refundable and confirms the reservation of your event date and motif inventory.
        </Text>

        <View style={styles.checkboxRow}>
          <TouchableOpacity style={[styles.checkbox, terms1 && styles.checkboxChecked]} onPress={() => setTerms1(!terms1)}>
            {terms1 && <Text style={styles.checkMark}>✓</Text>}
          </TouchableOpacity>
          <Text style={styles.checkboxLabel}>I agree to the terms and conditions above.</Text>
        </View>

        <View style={styles.checkboxRow}>
          <TouchableOpacity style={[styles.checkbox, terms2 && styles.checkboxChecked]} onPress={() => setTerms2(!terms2)}>
            {terms2 && <Text style={styles.checkMark}>✓</Text>}
          </TouchableOpacity>
          <Text style={styles.checkboxLabel}>I understand the down payment is non-refundable.</Text>
        </View>

        <Text style={styles.inputLabel}>Your Full Legal Name</Text>
        <TextInput style={styles.input} placeholder="Juan Dela Cruz" value={clientName} onChangeText={setClientName} />

        <TouchableOpacity style={styles.acceptBtn} onPress={handleAccept}>
          <Text style={styles.acceptText}>I Accept & Continue to Contract</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.pearl },
  backBtn: { padding: 16, alignItems: 'flex-start' },
  backText: { fontSize: 15, color: COLORS.rose, fontWeight: 'bold' },
  content: { padding: 20 },
  section: { fontSize: 18, fontWeight: 'bold', color: COLORS.plum, marginBottom: 16 },
  agreementText: { fontSize: 14, color: COLORS.gray, lineHeight: 22, marginBottom: 22 },
  checkboxRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  checkbox: { width: 24, height: 24, borderRadius: 6, borderWidth: 2, borderColor: COLORS.blush, marginRight: 10, alignItems: 'center', justifyContent: 'center' },
  checkboxChecked: { backgroundColor: COLORS.rose, borderColor: COLORS.rose },
  checkMark: { color: COLORS.white, fontWeight: 'bold', fontSize: 16 },
  checkboxLabel: { fontSize: 14, color: COLORS.plum, flex: 1 },
  inputLabel: { fontSize: 14, color: COLORS.plum, marginBottom: 6, marginTop: 10 },
  input: { backgroundColor: COLORS.soft, borderRadius: 14, padding: 15, fontSize: 15, color: COLORS.plum, marginBottom: 18 },
  acceptBtn: { backgroundColor: COLORS.rose, borderRadius: 14, padding: 18, alignItems: 'center' },
  acceptText: { color: COLORS.white, fontWeight: 'bold', fontSize: 16 },
});